import { Box, CircularProgress, Typography } from '@mui/material';

export const FullPageLoader = () => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      bgcolor: 'background.default',
      color: 'text.primary',
    }}
  >
    <CircularProgress size={48} thickness={4} />
    <Typography variant="h6" sx={{ mt: 2, fontWeight: 500, color: 'text.secondary' }}>
      Loading...
    </Typography>
  </Box>
);
