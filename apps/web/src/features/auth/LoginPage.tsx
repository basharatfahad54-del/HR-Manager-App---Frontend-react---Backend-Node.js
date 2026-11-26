import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { RHFTextField } from '../../components/forms/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../theme/ThemeContext';
import { apiErrorMessage } from '../../services/apiClient';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

const demos = [
  { label: 'HR Manager', email: 'hr@hrms.com' },
  { label: 'Admin', email: 'admin@hrms.com' },
  { label: 'Manager', email: 'manager@hrms.com' },
  { label: 'Employee', email: 'employee@hrms.com' },
];

export function LoginPage() {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleMode } = useThemeMode();
  const [serverError, setServerError] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  if (token) return <Navigate to={from} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Unable to sign in'));
    }
  });

  const quickSignIn = async (email: string) => {
    setServerError(null);
    try {
      await login(email, 'Demo@123');
      navigate(from, { replace: true });
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Unable to sign in'));
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        background: (theme) =>
          theme.palette.mode === 'light'
            ? 'radial-gradient(circle at top left, #dbeafe, transparent 45%), #f5f7fb'
            : 'radial-gradient(circle at top left, #172554, transparent 45%), #0b1220',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, boxShadow: 8 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack alignItems="center" spacing={1} mb={3}>
            <Box sx={{ width: 52, height: 52, borderRadius: 2.5, bgcolor: 'primary.main', color: 'white', display: 'grid', placeItems: 'center' }}>
              <LockOutlinedIcon />
            </Box>
            <Typography variant="h5">Welcome back</Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Sign in to manage your people operations
            </Typography>
          </Stack>

          {serverError && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setServerError(null)}>
              {serverError}
            </Alert>
          )}

          <form onSubmit={onSubmit} noValidate>
            <Stack spacing={1}>
              <RHFTextField name="email" control={control} label="Email address" type="email" autoComplete="email" autoFocus />
              <RHFTextField name="password" control={control} label="Password" type="password" autoComplete="current-password" />
              <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 1 }}>
                Sign in
              </Button>
            </Stack>
          </form>

          <Stack direction="row" justifyContent="space-between" mt={2}>
            <MuiLink component="button" type="button" onClick={toggleMode} underline="hover" color="text.secondary" variant="body2">
              Toggle theme
            </MuiLink>
            <MuiLink component={RouterLink} to="/forgot-password" underline="hover" variant="body2">
              Forgot password?
            </MuiLink>
          </Stack>

          <Divider sx={{ my: 3 }} />
          <Typography variant="caption" color="text.secondary">Quick demo sign in (password: Demo@123)</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1} mt={1}>
            {demos.map((demo) => (
              <Chip
                key={demo.email}
                label={demo.label}
                size="small"
                variant="outlined"
                onClick={() => void quickSignIn(demo.email)}
              />
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
