import { Breadcrumbs as MuiBreadcrumbs, Link, Typography } from '@mui/material';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { Link as RouterLink, useLocation } from 'react-router-dom';

const labels: Record<string, string> = {
  dashboard: 'Dashboard',
  employees: 'Employees',
  departments: 'Departments',
  attendance: 'Attendance',
  leaves: 'Leave management',
  reports: 'Reports',
  profile: 'My profile',
  new: 'Add new',
  edit: 'Edit',
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return null;

  return (
    <MuiBreadcrumbs separator={<NavigateNextIcon fontSize="small" />} aria-label="breadcrumb" sx={{ mb: 2 }}>
      <Link component={RouterLink} to="/dashboard" underline="hover" color="inherit" variant="body2">
        Home
      </Link>
      {parts.map((part, index) => {
        const label = labels[part] ?? (part.match(/^[0-9a-f-]{8,}$/i) ? 'Details' : part.replaceAll('-', ' '));
        const to = `/${parts.slice(0, index + 1).join('/')}`;
        const isLast = index === parts.length - 1;
        return isLast ? (
          <Typography key={to} variant="body2" color="text.primary" sx={{ textTransform: 'capitalize' }}>
            {label}
          </Typography>
        ) : (
          <Link key={to} component={RouterLink} to={to} underline="hover" color="inherit" variant="body2">
            {label}
          </Link>
        );
      })}
    </MuiBreadcrumbs>
  );
}
