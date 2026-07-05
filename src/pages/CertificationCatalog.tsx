import {
  Box,
  Typography,
  Card,
  CardContent,
  CardMedia,
  CardActionArea,
  Chip,
  Skeleton,
  Alert,
  Button,
  TextField,
  InputAdornment,
  Stack,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
} from '@mui/material';
import { Search, Clear, FilterAltOff, School } from '@mui/icons-material';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate, useSearchParams } from 'react-router';
import { db } from '../firebase/config';
import { Certification } from '../types';
import { EmptyState } from '../components/ui/EmptyState';

const DEMO_CERT: Certification & { createdAt?: string } = {
  id: 'demo',
  provider: 'AWS',
  title: 'AWS Certified Solutions Architect - Associate (Demo)',
  description:
    'Validate your expertise in designing distributed systems on AWS. This is a demo certification.',
  imageUrl: '',
  isPublished: true,
};

type SortKey = 'title-asc' | 'recent';

const CardSkeleton = () => (
  <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
    <Skeleton variant="rectangular" height={140} animation="wave" />
    <CardContent sx={{ flexGrow: 1 }}>
      <Skeleton variant="text" width="80%" height={28} />
      <Skeleton variant="text" width="100%" height={20} sx={{ mt: 1 }} />
      <Skeleton variant="text" width="60%" height={20} />
      <Skeleton variant="rounded" width={120} height={24} sx={{ mt: 2 }} />
    </CardContent>
  </Card>
);

const sortCerts = (
  certs: (Certification & { createdAt?: string })[],
  sortKey: SortKey,
) => {
  const copy = [...certs];
  if (sortKey === 'title-asc') {
    copy.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortKey === 'recent') {
    copy.sort((a, b) => {
      const ad = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bd = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (ad !== bd) return bd - ad;
      return a.id.localeCompare(b.id);
    });
  }
  return copy;
};

export const CertificationCatalog = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('q') ?? '';
  const providerFilter = (searchParams.get('providers') ?? '')
    .split(',')
    .filter(Boolean);
  const sort = (searchParams.get('sort') ?? 'title-asc') as SortKey;

  const updateParams = (next: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([k, v]) => {
      if (v === null || v === '') params.delete(k);
      else params.set(k, v);
    });
    setSearchParams(params, { replace: true });
  };

  const { data: certifications, isLoading, error } = useQuery({
    queryKey: ['certifications'],
    retry: false,
    queryFn: async () => {
      const q = query(
        collection(db, 'certifications'),
        where('isPublished', '==', true),
      );
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(
        (d) => ({ id: d.id, ...d.data() } as Certification & { createdAt?: string }),
      );
      if (docs.length === 0) docs.push(DEMO_CERT);
      return docs;
    },
  });

  const certs = certifications || [];
  const providers = useMemo(
    () => Array.from(new Set(certs.map((c) => c.provider))).sort(),
    [certs],
  );

  const filteredCerts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return certs.filter((c) => {
      if (providerFilter.length > 0 && !providerFilter.includes(c.provider))
        return false;
      if (!term) return true;
      return (
        c.title.toLowerCase().includes(term) ||
        c.provider.toLowerCase().includes(term) ||
        c.description.toLowerCase().includes(term)
      );
    });
  }, [certs, search, providerFilter]);

  const sorted = useMemo(() => sortCerts(filteredCerts, sort), [filteredCerts, sort]);

  const toggleProvider = (provider: string) => {
    const next = providerFilter.includes(provider)
      ? providerFilter.filter((p) => p !== provider)
      : [...providerFilter, provider];
    updateParams({ providers: next.join(',') });
  };

  const clearFilters = () => {
    updateParams({ q: null, providers: null });
  };

  const hasActiveFilters = !!search || providerFilter.length > 0;

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: { xs: '1.75rem', sm: '2.125rem' } }}>
        Certification Catalog
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Select a certification to begin your practice journey.
      </Typography>

      {/* Search + sort row */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 2, alignItems: { sm: 'center' } }}
      >
        <TextField
          placeholder="Search by title, provider, or description"
          value={search}
          onChange={(e) => updateParams({ q: e.target.value || null })}
          fullWidth
          size="small"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => updateParams({ q: null })}>
                    <Clear fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
        <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 200 } }}>
          <InputLabel id="catalog-sort-label">Sort by</InputLabel>
          <Select
            labelId="catalog-sort-label"
            label="Sort by"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value as SortKey })}
          >
            <MenuItem value="title-asc">Title A → Z</MenuItem>
            <MenuItem value="recent">Recently added</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      {/* Provider filter chips */}
      {providers.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }}>
          {providers.map((p) => {
            const active = providerFilter.includes(p);
            return (
              <Chip
                key={p}
                label={p}
                onClick={() => toggleProvider(p)}
                color={active ? 'primary' : 'default'}
                variant={active ? 'filled' : 'outlined'}
                clickable
              />
            );
          })}
          {hasActiveFilters && (
            <Chip
              icon={<FilterAltOff sx={{ fontSize: 16 }} />}
              label="Clear filters"
              size="small"
              onClick={clearFilters}
              variant="outlined"
            />
          )}
        </Stack>
      )}

      {error && (
        <Alert
          severity="warning"
          sx={{ mb: 3 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => navigate('/practice/demo')}
            >
              Try Demo
            </Button>
          }
        >
          Couldn't load certifications. You can still try the demo.
        </Alert>
      )}

      {isLoading ? (
        <Box>
          <Skeleton variant="text" width={120} height={32} sx={{ mb: 2 }} />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 3,
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </Box>
        </Box>
      ) : certs.length === 0 ? (
        <EmptyState
          icon={<School />}
          title="No certifications yet"
          description="Ask an admin to upload some, or try the demo."
          action={{
            label: 'Try demo questions',
            onClick: () => navigate('/practice/demo'),
          }}
        />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Search />}
          title="No matches"
          description="Adjust your search or clear the active filters."
          action={{ label: 'Clear filters', onClick: clearFilters, variant: 'outlined' }}
        />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
            },
            gap: 3,
          }}
        >
          {sorted.map((cert) => (
            <Card
              key={cert.id}
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'transform 0.2s, box-shadow 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 6,
                },
              }}
            >
              <CardActionArea
                onClick={() => navigate(`/catalog/${cert.id}`)}
                sx={{
                  flexGrow: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                }}
              >
                {cert.imageUrl ? (
                  <CardMedia
                    component="img"
                    height="140"
                    image={cert.imageUrl}
                    alt={cert.title}
                    onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                      // Broken URL → generic local placeholder
                      e.currentTarget.src = '/certs/placeholder.svg';
                    }}
                  />
                ) : (
                  <Box
                    sx={{
                      height: 140,
                      background: (t) =>
                        `linear-gradient(135deg, ${t.palette.primary.main} 0%, ${t.palette.secondary.main} 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography
                      variant="h3"
                      sx={{ fontWeight: 700, color: '#fff' }}
                    >
                      {cert.provider.charAt(0)}
                    </Typography>
                  </Box>
                )}
                <CardContent sx={{ flexGrow: 1 }}>
                  <Typography
                    variant="overline"
                    sx={{
                      fontWeight: 700,
                      color: 'text.secondary',
                      letterSpacing: 0.4,
                    }}
                  >
                    {cert.provider}
                  </Typography>
                  <Typography
                    gutterBottom
                    variant="h6"
                    component="div"
                    sx={{ fontWeight: 700 }}
                  >
                    {cert.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 2 }}
                  >
                    {cert.description.length > 100
                      ? cert.description.slice(0, 100) + '…'
                      : cert.description}
                  </Typography>
                  <Chip
                    label="Practice Available"
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                </CardContent>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
};
