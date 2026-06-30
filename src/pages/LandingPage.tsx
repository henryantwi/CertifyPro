import { Box, Button, Container, Typography, Paper } from '@mui/material';
import { useNavigate } from 'react-router';
import { School, AccessTime, Insights } from '@mui/icons-material';

export const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box 
        sx={{ 
          pt: 15, 
          pb: 8, 
          textAlign: 'center',
          background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
          color: 'white'
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 800 }}>
            Master Your Next Certification
          </Typography>
          <Typography variant="h5" sx={{ mb: 4, opacity: 0.9, fontWeight: 400 }}>
            Professional practice exams for AWS, Microsoft, Databricks, and more.
            Simulate the real test environment, analyze your weaknesses, and pass with confidence.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button 
              variant="contained" 
              size="large" 
              sx={{ 
                bgcolor: 'white', 
                color: 'primary.main',
                fontWeight: 700,
                px: 4,
                py: 1.5,
                '&:hover': { bgcolor: 'grey.100' }
              }}
              onClick={() => navigate('/catalog')}
            >
              Explore Certifications
            </Button>
            <Button 
              variant="outlined" 
              size="large" 
              sx={{ 
                color: 'white',
                borderColor: 'white',
                fontWeight: 700,
                px: 4,
                py: 1.5,
                '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: 'white' }
              }}
              onClick={() => navigate('/practice/demo')}
            >
              Try Sample Questions
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 10 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 4 }}>
          <Box>
            <Paper elevation={0} sx={{ p: 4, height: '100%', textAlign: 'center', bgcolor: 'transparent' }}>
              <School sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom fontWeight="700">Realistic Exam Simulation</Typography>
              <Typography color="text.secondary">
                Practice with time limits, exact question formats, and full mock exams that mirror the real certification tests.
              </Typography>
            </Paper>
          </Box>
          <Box>
            <Paper elevation={0} sx={{ p: 4, height: '100%', textAlign: 'center', bgcolor: 'transparent' }}>
              <Insights sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom fontWeight="700">Deep Analytics</Typography>
              <Typography color="text.secondary">
                Identify your weak domains immediately. Our dashboard tracks your progress and suggests where to focus your study time.
              </Typography>
            </Paper>
          </Box>
          <Box>
            <Paper elevation={0} sx={{ p: 4, height: '100%', textAlign: 'center', bgcolor: 'transparent' }}>
              <AccessTime sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom fontWeight="700">Learn on Your Schedule</Typography>
              <Typography color="text.secondary">
                Use Practice Mode to get immediate feedback and read detailed explanations, or Exam Mode for the ultimate test.
              </Typography>
            </Paper>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};
