import { Typography, Box, Paper } from '@mui/material';

export const Analytics = () => (
  <Box>
    <Typography variant="h4" fontWeight="bold" gutterBottom>Analytics</Typography>
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography color="text.secondary">Your performance metrics will appear here.</Typography>
    </Paper>
  </Box>
);

export const Bookmarks = () => (
  <Box>
    <Typography variant="h4" fontWeight="bold" gutterBottom>Bookmarks</Typography>
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography color="text.secondary">Your saved questions.</Typography>
    </Paper>
  </Box>
);

export const Settings = () => (
  <Box>
    <Typography variant="h4" fontWeight="bold" gutterBottom>Settings</Typography>
    <Paper sx={{ p: 3, mt: 3 }}>
      <Typography color="text.secondary">Application settings.</Typography>
    </Paper>
  </Box>
);
