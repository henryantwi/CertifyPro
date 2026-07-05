import { Box, Typography, Paper, Card, CardContent, Skeleton, Alert, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import { Attempt, Certification } from '../types';
import {
  School,
  TrendingUp,
  AccessTime,
  LocalFireDepartment,
  School as SchoolIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router';
import { useMemo } from 'react';
import { computeStreak } from '../lib/streak';
import { EmptyState } from '../components/ui/EmptyState';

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
      const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Attempt));
      docs.sort(
        (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime(),
      );
      return docs;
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
      snapshot.forEach((d) => {
        certMap[d.id] = (d.data() as Certification).title;
      });
      return certMap;
    },
  });

  const safeAttempts = attempts || [];
  const recentAttempts = safeAttempts.slice(0, 10);
  const completedExams = safeAttempts.filter(
    (a) => a.mode === 'exam' && a.status === 'completed',
  );
  const practiceCount = safeAttempts.filter((a) => a.mode === 'practice').length;
  const averageScore =
    completedExams.length > 0
      ? Math.round(
          completedExams.reduce((acc, curr) => acc + (curr.score || 0), 0) /
            completedExams.length,
        )
      : 0;

  const streak = useMemo(() => computeStreak(safeAttempts), [safeAttempts]);

  const stats = [
    {
      label: 'Exams Completed',
      value: completedExams.length,
      icon: <School />,
      color: 'primary.main',
    },
    {
      label: 'Average Score',
      value: `${averageScore}%`,
      icon: <TrendingUp />,
      color: 'secondary.main',
    },
    {
      label: 'Practice Sessions',
      value: practiceCount,
      icon: <AccessTime />,
      color: 'success.main',
    },
    {
      label: 'Current Streak',
      value:
        streak.current > 0
          ? `${streak.current}d`
          : streak.lastActivityDaysAgo !== null
            ? `−${streak.lastActivityDaysAgo}d`
            : '—',
      icon: <LocalFireDepartment />,
      color: 'warning.main',
      caption:
        streak.current > 0
          ? streak.current === streak.longest
            ? 'New personal best!'
            : `Longest: ${streak.longest}d`
          : streak.lastActivityDaysAgo !== null
            ? `Last activity ${streak.lastActivityDaysAgo}d ago`
            : 'Start a session today',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: { xs: '1.75rem', sm: '2.125rem' }, wordBreak: 'break-word' }}>
        Welcome back, {user?.displayName || 'Student'}!
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>
        Track your certification progress and recent activity.
      </Typography>

      {/* Stat cards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, 1fr)',
            md: 'repeat(4, 1fr)',
          },
          gap: 3,
          mb: 5,
        }}
      >
        {stats.map((stat) => (
          <Paper
            key={stat.label}
            elevation={0}
            sx={{
              p: 2.5,
              display: 'flex',
              alignItems: 'center',
              border: '1px solid',
              borderColor: 'divider',
              minHeight: 88,
            }}
          >
            <Box
              sx={{
                p: 1.5,
                bgcolor: 'action.hover',
                borderRadius: 2,
                mr: 2,
                color: stat.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {stat.icon}
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography color="text.secondary" variant="caption">
                {stat.label}
              </Typography>
              {attemptsLoading ? (
                <Skeleton variant="text" width={80} height={32} />
              ) : (
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  {stat.value}
                </Typography>
              )}
              {stat.caption && !attemptsLoading && (
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', display: 'block', mt: 0.25 }}
                >
                  {stat.caption}
                </Typography>
              )}
            </Box>
          </Paper>
        ))}
      </Box>

      <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
        Recent Activity
      </Typography>

      {attemptsError ? (
        <Alert
          severity="warning"
          sx={{ flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' } }}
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
          {[0, 1, 2].map((i) => (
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
      ) : recentAttempts.length === 0 ? (
        <EmptyState
          icon={<SchoolIcon />}
          title="No activity yet"
          description="Start a practice session or exam to see your history here."
          action={{
            label: 'Browse Certifications',
            onClick: () => navigate('/catalog'),
          }}
        />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 3,
          }}
        >
          {recentAttempts.map((attempt) => (
            <Card key={attempt.id} variant="outlined">
              <CardContent>
                <Typography
                  variant="overline"
                  sx={{ fontWeight: 700 }}
                  color={attempt.mode === 'exam' ? 'error.main' : 'primary.main'}
                >
                  {attempt.mode === 'exam' ? 'Exam Simulation' : 'Practice Mode'}
                </Typography>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    mb: 1,
                    display: '-webkit-box',
                    overflow: 'hidden',
                    WebkitBoxOrient: 'vertical',
                    WebkitLineClamp: 2,
                  }}
                >
                  {certifications?.[attempt.certificationId] || attempt.certificationId}
                  {attempt.testTitle ? ` — ${attempt.testTitle}` : ''}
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
                      bgcolor: (t) =>
                        attempt.score! >= 70
                          ? t.palette.mode === 'dark'
                            ? 'rgba(34, 197, 94, 0.15)'
                            : 'rgba(34, 197, 94, 0.12)'
                          : t.palette.mode === 'dark'
                            ? 'rgba(239, 68, 68, 0.15)'
                            : 'rgba(239, 68, 68, 0.12)',
                      color: attempt.score >= 70 ? 'success.main' : 'error.main',
                    }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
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
