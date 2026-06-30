import { Box, Typography, Paper, Card, CardContent, Skeleton, Alert, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import { Attempt, Certification } from '../types';
import { School, TrendingUp, AccessTime } from '@mui/icons-material';
import { useNavigate } from 'react-router';

const FIVE_MIN = 1000 * 60 * 5;

export const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    data: attempts,
    isLoading: attemptsLoading,
    error: attemptsError,
  } = useQuery({
    queryKey: ['attempts', user?.uid],
    enabled: !!user,
    retry: false,
    staleTime: FIVE_MIN,
    gcTime: FIVE_MIN,
    queryFn: async () => {
      if (!user) return [];
      const q = query(collection(db, 'attempts'), where('userId', '==', user.uid));
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Attempt));
      docs.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
      );
      return docs.slice(0, 10);
    },
  });

  const { data: certifications } = useQuery({
    queryKey: ['certifications-metadata'],
    retry: false,
    staleTime: FIVE_MIN,
    gcTime: FIVE_MIN,
    queryFn: async () => {
      const snapshot = await getDocs(collection(db, 'certifications'));
      const certMap: Record<string, string> = {};
      snapshot.forEach(d => {
        certMap[d.id] = (d.data() as Certification).title;
      });
      return certMap;
    },
  });

  const safeAttempts = attempts || [];
  const completedExams = safeAttempts.filter(
    a => a.mode === 'exam' && a.status === 'completed',
  );
  const practiceCount = safeAttempts.filter(a => a.mode === 'practice').length;
  const averageScore =
    completedExams.length > 0
      ? Math.round(
          completedExams.reduce((acc, curr) => acc + (curr.score || 0), 0) /
            completedExams.length,
        )
      : 0;

  const stats = [
    {
      label: 'Exams Completed',
      value: completedExams.length,
      icon: <School />,
      color: 'primary.main',
      bg: 'primary.50',
    },
    {
      label: 'Average Score',
      value: `${averageScore}%`,
      icon: <TrendingUp />,
      color: 'secondary.main',
      bg: 'secondary.50',
    },
    {
      label: 'Practice Sessions',
      value: practiceCount,
      icon: <AccessTime />,
      color: 'success.main',
      bg: 'success.50',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
        Welcome back, {user?.displayName || 'Student'}!
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Track your certification progress and recent activity.
      </Typography>

      {/* Stat cards - render immediately */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 4,
          mb: 6,
        }}
      >
        {stats.map(stat => (
          <Paper
            key={stat.label}
            elevation={0}
            sx={{ p: 3, display: 'flex', alignItems: 'center', border: '1px solid', borderColor: 'divider' }}
          >
            <Box
              sx={{ p: 2, bgcolor: stat.bg, borderRadius: 2, mr: 2, color: stat.color }}
            >
              {stat.icon}
            </Box>
            <Box sx={{ flexGrow: 1 }}>
              <Typography color="text.secondary" variant="body2">
                {stat.label}
              </Typography>
              {attemptsLoading ? (
                <Skeleton variant="text" width={80} height={32} />
              ) : (
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {stat.value}
                </Typography>
              )}
            </Box>
          </Paper>
        ))}
      </Box>

      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
        Recent Activity
      </Typography>

      {attemptsError ? (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" onClick={() => navigate('/catalog')}>
              Browse Catalog
            </Button>
          }
        >
          Couldn't load your activity. Check your connection or try again later.
        </Alert>
      ) : attemptsLoading ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {[0, 1, 2].map(i => (
            <Card key={i} variant="outlined">
              <CardContent>
                <Skeleton variant="text" width={100} height={16} />
                <Skeleton variant="text" width="80%" height={28} sx={{ mt: 1 }} />
                <Skeleton variant="text" width={120} height={20} sx={{ mt: 1 }} />
                <Skeleton variant="rounded" width={90} height={24} sx={{ mt: 2 }} />
              </CardContent>
            </Card>
          ))}
        </Box>
      ) : safeAttempts.length === 0 ? (
        <Paper
          sx={{
            p: 4,
            textAlign: 'center',
            bgcolor: 'transparent',
            border: '1px dashed',
            borderColor: 'divider',
          }}
        >
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            No activity yet. Start a practice session or exam to see your history.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/catalog')}>
            Browse Certifications
          </Button>
        </Paper>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {safeAttempts.map(attempt => (
            <Card key={attempt.id} variant="outlined">
              <CardContent>
                <Typography
                  variant="overline"
                  sx={{ fontWeight: 'bold' }}
                  color={attempt.mode === 'exam' ? 'error.main' : 'primary.main'}
                >
                  {attempt.mode === 'exam' ? 'Exam Simulation' : 'Practice Mode'}
                </Typography>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 'bold',
                    mb: 1,
                    display: '-webkit-box',
                    overflow: 'hidden',
                    WebkitBoxOrient: 'vertical',
                    WebkitLineClamp: 2,
                  }}
                >
                  {certifications?.[attempt.certificationId] || attempt.certificationId}
                </Typography>
                <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>
                  {new Date(attempt.startTime).toLocaleDateString()}
                </Typography>
                {attempt.score !== undefined && (
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 1,
                      bgcolor: attempt.score >= 70 ? 'success.50' : 'error.50',
                      color: attempt.score >= 70 ? 'success.dark' : 'error.dark',
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      Score: {attempt.score}%
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
};
