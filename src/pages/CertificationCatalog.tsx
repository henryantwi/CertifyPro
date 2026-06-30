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
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Certification } from '../types';
import { useNavigate } from 'react-router';

const DEMO_CERT: Certification = {
  id: 'demo',
  provider: 'AWS',
  title: 'AWS Certified Solutions Architect - Associate (Demo)',
  description:
    'Validate your expertise in designing distributed systems on AWS. This is a demo certification.',
  imageUrl: '',
  isPublished: true,
};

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

export const CertificationCatalog = () => {
  const navigate = useNavigate();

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
        d => ({ id: d.id, ...d.data() } as Certification),
      );
      if (docs.length === 0) docs.push(DEMO_CERT);
      return docs;
    },
  });

  const certs = certifications || [];
  const providers = Array.from(new Set(certs.map(c => c.provider)));

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
        Certification Catalog
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Select a certification to begin your practice journey.
      </Typography>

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
            {[0, 1, 2, 3, 4, 5].map(i => (
              <CardSkeleton key={i} />
            ))}
          </Box>
        </Box>
      ) : providers.length === 0 ? (
        <Paper_empty navigate={navigate} />
      ) : (
        providers.map(provider => (
          <Box key={provider} sx={{ mb: 6 }}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 'bold',
                mb: 2,
                pb: 1,
                borderBottom: '1px solid',
                borderColor: 'divider',
              }}
            >
              {provider}
            </Typography>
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
              {certs
                .filter(c => c.provider === provider)
                .map(cert => (
                  <Card
                    key={cert.id}
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'transform 0.2s',
                      '&:hover': { transform: 'translateY(-4px)' },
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
                        />
                      ) : (
                        <Box
                          sx={{
                            height: 140,
                            bgcolor: 'primary.light',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Typography
                            variant="h3"
                            sx={{ fontWeight: 'bold' }}
                            color="white"
                          >
                            {provider.charAt(0)}
                          </Typography>
                        </Box>
                      )}
                      <CardContent sx={{ flexGrow: 1 }}>
                        <Typography
                          gutterBottom
                          variant="h6"
                          component="div"
                          sx={{ fontWeight: 'bold' }}
                        >
                          {cert.title}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2 }}
                        >
                          {cert.description.length > 100
                            ? cert.description.slice(0, 100) + '...'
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
          </Box>
        ))
      )}
    </Box>
  );
};

const Paper_empty = ({ navigate }: { navigate: (path: string) => void }) => (
  <Box
    sx={{
      p: 6,
      textAlign: 'center',
      border: '1px dashed',
      borderColor: 'divider',
      borderRadius: 2,
    }}
  >
    <Typography color="text.secondary" sx={{ mb: 2 }}>
      No certifications available yet. Ask an admin to upload some, or try the demo.
    </Typography>
    <Button variant="contained" onClick={() => navigate('/practice/demo')}>
      Try Demo Questions
    </Button>
  </Box>
);
