import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardContent, Link as MuiLink, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink } from 'react-router-dom';
import { z } from 'zod';
import { RHFTextField } from '../../components/forms/FormFields';
import { apiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/auth.service';

const schema = z.object({ email: z.string().trim().email('Enter a valid email address') });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });
  const [message, setMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const response = await authService.forgotPassword(values.email);
      setMessage(response.data.message);
      setToken(response.data.devToken ?? null);
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not request a reset link'));
    }
  });

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 460 }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" mb={1}>Reset your password</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Enter your account email and we'll generate a reset link.
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
          {token && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Development token: <strong>{token}</strong>
              <br />
              <MuiLink component={RouterLink} to={`/reset-password?token=${token}`}>Continue to reset password</MuiLink>
            </Alert>
          )}
          <form onSubmit={onSubmit} noValidate>
            <Stack spacing={1}>
              <RHFTextField name="email" control={control} label="Email address" type="email" />
              <Button type="submit" variant="contained" size="large">Send reset link</Button>
              <MuiLink component={RouterLink} to="/login" underline="hover" color="text.secondary" variant="body2" textAlign="center">
                Back to sign in
              </MuiLink>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
