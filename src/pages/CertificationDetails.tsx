import { Box, Typography, Button, Paper, Stack, Divider, List, ListItem, ListItemText, ListItemIcon, Skeleton, Alert, Card, CardContent, Chip } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Certification, Section, Test, Attempt } from '../types';
import { useParams, useNavigate } from 'react-router';
import { PlayArrow, Assessment, CheckCircle, Quiz, EmojiEvents } from '@mui/icons-material';
import { useAuth } from '../firebase/auth';

export const CertificationDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: cert, isLoading: certLoading, error: certError } = useQuery({
    queryKey: ['certification', id],
    retry: false,
    queryFn: async () => {
      if (!id) return null;
      if (id === 'demo') {
        return {
          id: 'demo',
          provider: 'AWS',
          title: 'AWS Certified Solutions Architect - Associate (Demo)',
          description: 'Validate your expertise in designing distributed systems on AWS. This is a demo certification.',
          imageUrl: '',
          isPublished: true,
        } as Certification;
      }
      const docRef = doc(db, 'certifications', id);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? ({ id: docSnap.id, ...docSnap.data() } as Certification) : null;
    },
  });

  const { data: sections, isLoading: sectionsLoading } = useQuery({
    queryKey: ['sections', id],
    retry: false,
    queryFn: async () => {
      if (!id) return [];
      if (id === 'demo') {
        return [
          { id: 'sec1', certificationId: 'demo', title: 'Design Secure Architectures', order: 1 },
          { id: 'sec2', certificationId: 'demo', title: 'Design Resilient Architectures', order: 2 },
        ] as Section[];
      }
      const q = query(collection(db, 'sections'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Section));
      docs.sort((a, b) => a.order - b.order);
      return docs;
    },
  });

  // The user's attempts — same key/shape as Dashboard so the cache is shared.
  const { data: myAttempts } = useQuery({
    queryKey: ['attempts', user?.uid],
    enabled: !!user,
    queryFn: async () => {
      const q = query(collection(db, 'attempts'), where('userId', '==', user!.uid));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Attempt));
    },
  });

  /** Best score + attempt count for one test. */
  const statsFor = (testDocId: string) => {
    const done = (myAttempts ?? []).filter(
      a => a.testId === testDocId && a.status === 'completed' && a.score !== undefined,
    );
    if (done.length === 0) return null;
    return { best: Math.max(...done.map(a => a.score!)), count: done.length };
  };

  const { data: tests, isLoading: testsLoading } = useQuery({
    queryKey: ['tests', id],
    retry: false,
    queryFn: async () => {
      if (!id || id === 'demo') return [] as Test[];
      const q = query(collection(db, 'tests'), where('certificationId', '==', id));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Test));
      docs.sort((a, b) => a.order - b.order);
      return docs;
    },
  });

  if (certLoading) {
    return (
      <Box>
        <Paper sx={{ p: 4, mb: 4, bgcolor: 'primary.main' }}>
          <Skeleton variant="text" width={80} height={20} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
          <Skeleton variant="text" width="60%" height={48} sx={{ bgcolor: 'rgba(255,255,255,0.2)', mt: 1 }} />
          <Skeleton variant="text" width="80%" height={24} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
          <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
            <Skeleton variant="rounded" width={160} height={42} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
            <Skeleton variant="rounded" width={160} height={42} sx={{ bgcolor: 'rgba(255,255,255,0.2)' }} />
          </Stack>
        </Paper>
        <Skeleton variant="text" width={200} height={32} sx={{ mb: 2 }} />
        <Paper>
          {[0, 1, 2].map(i => (
            <Box key={i} sx={{ p: 2 }}>
              <Skeleton variant="text" width="50%" height={24} />
              <Skeleton variant="text" width={80} height={18} />
            </Box>
          ))}
        </Paper>
      </Box>
    );
  }

  if (certError || !cert) {
    return (
      <Alert
        severity="warning"
        action={
          <Button color="inherit" size="small" onClick={() => navigate('/catalog')}>
            Back to Catalog
          </Button>
        }
      >
        Certification not found or failed to load.
      </Alert>
    );
  }

  return (
    <Box>
      <Paper
        sx={{
          p: { xs: 2, sm: 3, md: 4 },
          mb: 4,
          color: '#fff',
          backgroundColor: 'primary.main',
          background: `linear-gradient(90deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.1) 100%), url(/certs/${cert.id}-hero.svg) center / cover no-repeat, var(--mui-palette-primary-main, #2563eb)`,
        }}
      >
        <Typography variant="overline" fontWeight="bold">{cert.provider}</Typography>
        <Typography
          variant="h3"
          fontWeight="bold"
          gutterBottom
          sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '3rem' }, wordBreak: 'break-word' }}
        >
          {cert.title}
        </Typography>
        <Typography
          variant="h6"
          sx={{ opacity: 0.9, mb: 4, fontSize: { xs: '1rem', sm: '1.25rem' } }}
        >
          {cert.description}
        </Typography>
        
        {/* Direct buttons only for legacy certs without named tests */}
        {!testsLoading && (tests?.length ?? 0) === 0 && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              variant="contained"
              color="secondary"
              size="large"
              startIcon={<PlayArrow />}
              onClick={() => navigate(`/practice/${cert.id}`)}
              sx={{ fontWeight: 'bold', width: { xs: '100%', sm: 'auto' } }}
            >
              Practice Mode
            </Button>
            <Button
              variant="outlined"
              size="large"
              startIcon={<Assessment />}
              onClick={() => navigate(`/exam/${cert.id}`)}
              sx={{
                color: 'white',
                borderColor: 'white',
                width: { xs: '100%', sm: 'auto' },
                '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' },
              }}
            >
              Exam Simulation
            </Button>
          </Stack>
        )}
      </Paper>

      {(testsLoading || (tests?.length ?? 0) > 0) && (
        <>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>Practice Tests</Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
              gap: 2,
              mb: 4,
            }}
          >
            {testsLoading
              ? [0, 1].map(i => <Skeleton key={i} variant="rounded" height={140} />)
              : tests!.map(test => {
                  const stats = statsFor(test.id);
                  return (
                  <Card key={test.id} variant="outlined">
                    <CardContent>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'flex-start', mb: 1.5, flexWrap: 'wrap' }}
                      >
                        <Quiz color="primary" sx={{ mt: 0.25, flexShrink: 0 }} />
                        <Typography
                          variant="h6"
                          sx={{ fontWeight: 600, flex: 1, minWidth: 0, wordBreak: 'break-word' }}
                        >
                          {test.title}
                        </Typography>
                        <Chip label={`#${test.order}`} size="small" variant="outlined" sx={{ flexShrink: 0 }} />
                      </Stack>
                      <Box sx={{ mb: 1.5, minHeight: 24 }}>
                        {stats ? (
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                            <Chip
                              icon={<EmojiEvents />}
                              label={`Best ${stats.best}%`}
                              size="small"
                              color={stats.best >= 70 ? 'success' : 'warning'}
                            />
                            <Typography variant="caption" color="text.secondary">
                              {stats.count} attempt{stats.count === 1 ? '' : 's'}
                            </Typography>
                          </Stack>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            Not attempted yet
                          </Typography>
                        )}
                      </Box>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<PlayArrow />}
                          onClick={() => navigate(`/practice/${cert.id}/${test.id}`)}
                          sx={{ width: { xs: '100%', sm: 'auto' } }}
                        >
                          Practice
                        </Button>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Assessment />}
                          onClick={() => navigate(`/exam/${cert.id}/${test.id}`)}
                          sx={{ width: { xs: '100%', sm: 'auto' } }}
                        >
                          Exam
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                  );
                })}
          </Box>
        </>
      )}

      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>Curriculum Domains</Typography>
      <Paper sx={{ mb: 4 }}>
        {sectionsLoading ? (
          <Box>
            {[0, 1, 2].map(i => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', p: 2, gap: 2 }}>
                <Skeleton variant="circular" width={24} height={24} />
                <Box sx={{ flexGrow: 1 }}>
                  <Skeleton variant="text" width="40%" height={20} />
                  <Skeleton variant="text" width={70} height={16} />
                </Box>
              </Box>
            ))}
          </Box>
        ) : (
          <List>
            {sections?.map((section, index) => (
              <Box key={section.id}>
                <ListItem>
                  <ListItemIcon>
                    <CheckCircle color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary={<Typography sx={{ fontWeight: 500 }}>{section.title}</Typography>}
                    secondary={`Domain ${section.order}`}
                  />
                </ListItem>
                {index < (sections.length - 1) && <Divider />}
              </Box>
            ))}
            {sections?.length === 0 && (
              <ListItem>
                <ListItemText primary="No sections found for this certification." />
              </ListItem>
            )}
          </List>
        )}
      </Paper>
    </Box>
  );
};
