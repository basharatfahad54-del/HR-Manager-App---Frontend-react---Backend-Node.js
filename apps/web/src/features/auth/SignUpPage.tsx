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
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { RHFSelect, RHFTextField } from '../../components/forms/FormFields';
import { useAuth } from '../../context/AuthContext';
import { useThemeMode } from '../../theme/ThemeContext';
import { apiErrorMessage } from '../../services/apiClient';

const schema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120, 'Full name is too long'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  role: z.enum(['EMPLOYEE', 'DEPARTMENT_MANAGER', 'HR_MANAGER']),
});
type FormValues = z.infer<typeof schema>;

const roles = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'DEPARTMENT_MANAGER', label: 'Department manager' },
  { value: 'HR_MANAGER', label: 'HR manager' },
];

export function SignUpPage() {
  const { signup, token } = useAuth();
  const navigate = useNavigate();
  const { toggleMode } = useThemeMode();
  const reducedMotion = useReducedMotion();
  const [serverError, setServerError] = useState<string | null>(null);
  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '', role: 'EMPLOYEE' },
  });

  if (token) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await signup(values);
      navigate('/', { replace: true });
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Unable to create account'));
    }
  });

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        background: (theme) =>
          theme.palette.mode === 'light'
            ? 'radial-gradient(circle at top left, #ede9fe, transparent 45%), #f5f7fb'
            : 'radial-gradient(circle at top left, #2e1065, transparent 45%), #0b1220',
      }}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: 480 }}
      >
        <Card sx={{ boxShadow: 8 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack alignItems="center" spacing={1} mb={3}>
              <Box
                sx={{
                  width: 52,
                  height: 52,
                  borderRadius: 2.5,
                  bgcolor: 'primary.main',
                  color: 'white',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <PersonAddOutlinedIcon />
              </Box>
              <Typography variant="h5">Create an account</Typography>
              <Typography variant="body2" color="text.secondary" textAlign="center">
                Join the demo workspace and start exploring
              </Typography>
            </Stack>

            {serverError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={() => setServerError(null)}>
                {serverError}
              </Alert>
            )}

            <form onSubmit={onSubmit} noValidate>
              <Stack spacing={1}>
                <RHFTextField name="fullName" control={control} label="Full name" autoComplete="name" autoFocus />
                <RHFTextField name="email" control={control} label="Email address" type="email" autoComplete="email" />
                <RHFTextField
                  name="password"
                  control={control}
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                />
                <RHFSelect name="role" control={control} label="Role" options={roles} />
                <Button type="submit" variant="contained" size="large" fullWidth sx={{ mt: 1 }}>
                  Create account
                </Button>
              </Stack>
            </form>

            <Stack direction="row" justifyContent="space-between" mt={2}>
              <MuiLink
                component="button"
                type="button"
                onClick={toggleMode}
                underline="hover"
                color="text.secondary"
                variant="body2"
              >
                Toggle theme
              </MuiLink>
              <MuiLink component={RouterLink} to="/login" underline="hover" variant="body2">
                Already have an account? Sign in
              </MuiLink>
            </Stack>

            <Divider sx={{ my: 3 }} />
            <Typography variant="caption" color="text.secondary">
              Prefer a ready-made role? Use a demo account.
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={1} mt={1}>
              <Chip label="HR Manager" size="small" variant="outlined" onClick={() => navigate('/login')} />
              <Chip label="Employee" size="small" variant="outlined" onClick={() => navigate('/login')} />
            </Stack>
          </CardContent>
        </Card>
      </motion.div>
    </Box>
  );
}
