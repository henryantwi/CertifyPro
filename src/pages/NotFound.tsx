import { Box } from '@mui/material';
import { SearchOff } from '@mui/icons-material';
import { useNavigate } from 'react-router';
import { EmptyState } from '../components/ui/EmptyState';

export const NotFound = () => {
  const navigate = useNavigate();
  return (
    <Box sx={{ maxWidth: 560, mx: 'auto', mt: { xs: 8, md: 14 }, px: 2 }}>
      <EmptyState
        icon={<SearchOff />}
        title="Page not found"
        description="The page you're looking for doesn't exist or may have moved."
        action={{ label: 'Go home', onClick: () => navigate('/') }}
        secondaryAction={{ label: 'Browse catalog', onClick: () => navigate('/catalog') }}
      />
    </Box>
  );
};
