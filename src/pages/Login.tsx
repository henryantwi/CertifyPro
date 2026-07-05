import { Box, Button, Typography, Paper, Alert } from '@mui/material';
import { Google, GitHub, Microsoft } from '@mui/icons-material';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, githubProvider, microsoftProvider } from '../firebase/config';
import { useNavigate } from 'react-router';
import { useAuth } from '../firebase/auth';
import { useEffect, useState } from 'react';

export const Login = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const handleSignIn = async (provider: any) => {
    try {
      setErrorMsg('');
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error('Error signing in', error);
      if (error.code === 'auth/popup-blocked' || error.code === 'auth/cancelled-popup-request') {
        setErrorMsg('Popups are blocked by this preview frame. Please open the app in a new tab to sign in, or enable popups.');
      } else {
        setErrorMsg(error.message || 'Error signing in');
      }
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', p: 2 }}>
      <Paper variant="outlined" sx={{ p: { xs: 4, sm: 6 }, maxWidth: 400, width: '100%', textAlign: 'center', borderRadius: 2 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, fontSize: { xs: '1.75rem', sm: '2.125rem' } }} gutterBottom>Sign In</Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Access your practice exams and analytics
        </Typography>

        {errorMsg && (
          <Alert severity="error" sx={{ mb: 3, textAlign: 'left' }}>
            {errorMsg}
          </Alert>
        )}
        
        <Button 
          variant="outlined" 
          fullWidth 
          size="large"
          startIcon={<Google />}
          onClick={() => handleSignIn(googleProvider)}
          sx={{ mb: 2, py: 1.5 }}
        >
          Continue with Google
        </Button>
        <Button 
          variant="outlined" 
          fullWidth 
          size="large"
          startIcon={<GitHub />}
          onClick={() => handleSignIn(githubProvider)}
          sx={{ mb: 2, py: 1.5 }}
        >
          Continue with GitHub
        </Button>
        <Button
          variant="outlined"
          fullWidth
          size="large"
          startIcon={<Microsoft />}
          onClick={() => handleSignIn(microsoftProvider)}
          sx={{ mb: 2, py: 1.5 }}
        >
          Continue with Microsoft
        </Button>
        <Button 
          variant="text" 
          fullWidth 
          size="large"
          onClick={() => navigate('/practice/demo')}
          sx={{ py: 1.5 }}
        >
          Try Sample Questions (No Login)
        </Button>
      </Paper>
    </Box>
  );
};
