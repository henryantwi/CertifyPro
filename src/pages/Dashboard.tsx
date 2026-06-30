import { Box, Typography, Paper, Card, CardContent, CircularProgress } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../firebase/auth';
import { Attempt, Certification } from '../types';
import { School, TrendingUp, AccessTime } from '@mui/icons-material';

export const Dashboard = () => {
  const { user } = useAuth();

  const { data: attempts, isLoading } = useQuery({
    queryKey: ['attempts', user?.uid],
    retry: false,
    queryFn: async () => {
      if (!user) return [];
      const q = query(collection(db, 'attempts'), where('userId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attempt));
      docs.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
      return docs.slice(0, 10);
    },
    enabled: !!user,
  });

  const { data: certifications } = useQuery({
    queryKey: ['certifications-metadata'],
    queryFn: async () => {
      const q = query(collection(db, 'certifications'));
      const snapshot = await getDocs(q);
      const certMap: Record<string, string> = {};
      snapshot.forEach(doc => {
        certMap[doc.id] = (doc.data() as Certification).title;
      });
      return certMap;
    },
    retry: false
  });

  if (isLoading) return <CircularProgress />;

  const completedExams = attempts?.filter(a => a.mode === 'exam' && a.status === 'completed') || [];
  const averageScore = completedExams.length > 0
    ? Math.round(completedExams.reduce((acc, curr) => acc + (curr.score || 0), 0) / completedExams.length)
    : 0;

  return (
    <Box>
      <Typography variant="h4" fontWeight="bold" gutterBottom>Welcome back, {user?.displayName || 'Student'}!</Typography>
      <Typography color="text.secondary" mb={4}>Track your certification progress and recent activity.</Typography>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 4, mb: 6 }}>
        <Box>
          <Paper elevation={0} sx={{ p: 3, display: 'flex', alignItems: 'center', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 2, bgcolor: 'primary.50', borderRadius: 2, mr: 2, color: 'primary.main' }}>
              <School />
            </Box>
            <Box>
              <Typography color="text.secondary" variant="body2">Exams Completed</Typography>
              <Typography variant="h5" fontWeight="bold">{completedExams.length}</Typography>
            </Box>
          </Paper>
        </Box>
        <Box>
          <Paper elevation={0} sx={{ p: 3, display: 'flex', alignItems: 'center', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 2, bgcolor: 'secondary.50', borderRadius: 2, mr: 2, color: 'secondary.main' }}>
              <TrendingUp />
            </Box>
            <Box>
              <Typography color="text.secondary" variant="body2">Average Score</Typography>
              <Typography variant="h5" fontWeight="bold">{averageScore}%</Typography>
            </Box>
          </Paper>
        </Box>
        <Box>
          <Paper elevation={0} sx={{ p: 3, display: 'flex', alignItems: 'center', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ p: 2, bgcolor: 'success.50', borderRadius: 2, mr: 2, color: 'success.main' }}>
              <AccessTime />
            </Box>
            <Box>
              <Typography color="text.secondary" variant="body2">Practice Sessions</Typography>
              <Typography variant="h5" fontWeight="bold">
                {attempts?.filter(a => a.mode === 'practice').length || 0}
              </Typography>
            </Box>
          </Paper>
        </Box>
      </Box>

      <Typography variant="h5" fontWeight="bold" gutterBottom>Recent Activity</Typography>
      {attempts?.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', bgcolor: 'transparent', border: '1px dashed', borderColor: 'divider' }}>
          <Typography color="text.secondary">No activity yet. Start a practice session or exam to see your history.</Typography>
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 3 }}>
          {attempts?.map(attempt => (
            <Box key={attempt.id}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="overline" color={attempt.mode === 'exam' ? 'error.main' : 'primary.main'} fontWeight="bold">
                    {attempt.mode === 'exam' ? 'Exam Simulation' : 'Practice Mode'}
                  </Typography>
                  <Typography variant="h6" fontWeight="bold" sx={{ mb: 1, display: '-webkit-box', overflow: 'hidden', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2 }}>
                    {certifications ? certifications[attempt.certificationId] || attempt.certificationId : attempt.certificationId}
                  </Typography>
                  <Typography color="text.secondary" variant="body2" mb={2}>
                    {new Date(attempt.startTime).toLocaleDateString()}
                  </Typography>
                  {attempt.score !== undefined && (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', px: 1.5, py: 0.5, borderRadius: 1, bgcolor: attempt.score >= 70 ? 'success.50' : 'error.50', color: attempt.score >= 70 ? 'success.dark' : 'error.dark' }}>
                      <Typography variant="body2" fontWeight="bold">Score: {attempt.score}%</Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};
