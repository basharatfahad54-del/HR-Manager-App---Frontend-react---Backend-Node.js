import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function UnauthorizedPage() {
  return (
    <Box sx={{ minHeight: '70vh', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <Box>
        <Typography variant="h1" color="warning.main" fontWeight={800}>403</Typography>
        <Typography variant="h5" mb={1}>Access denied</Typography>
        <Typography color="text.secondary" mb={3}>Your role does not have permission to view this page.</Typography>
        <Button component={Link} to="/dashboard" variant="contained">Back to dashboard</Button>
      </Box>
    </Box>
  );
}
