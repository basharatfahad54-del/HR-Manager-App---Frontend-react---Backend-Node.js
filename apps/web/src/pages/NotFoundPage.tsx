import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <Box>
        <Typography variant="h1" color="primary.main" fontWeight={800}>404</Typography>
        <Typography variant="h5" mb={1}>Page not found</Typography>
        <Typography color="text.secondary" mb={3}>The page you are looking for does not exist.</Typography>
        <Button component={Link} to="/dashboard" variant="contained">Back to dashboard</Button>
      </Box>
    </Box>
  );
}
