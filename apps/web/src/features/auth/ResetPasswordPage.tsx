import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardContent, Link as MuiLink, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { RHFTextField } from '../../components/forms/FormFields';
import { apiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/auth.service';

const schema = z
  .object({
    token: z.string().min(10, 'Reset token is required'),
    password: z.string().min(8, 'At least 8 characters').regex(/[A-Z]/, 'Add an uppercase letter').regex(/[0-9]/, 'Add a number'),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  });
type FormValues = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const { control, handleSubmit } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { token: params.get('token') ?? '', password: '', confirm: '' },
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await authService.resetPassword(values.token, values.password);
      setMessage('Password reset successfully. You can now sign in.');
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not reset password'));
    }
  });

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 460 }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" mb={1}>Choose a new password</Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>Use at least 8 characters with uppercase and a number.</Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}
          <form onSubmit={onSubmit} noValidate>
            <Stack spacing={1}>
              <RHFTextField name="token" control={control} label="Reset token" />
              <RHFTextField name="password" control={control} label="New password" type="password" />
              <RHFTextField name="confirm" control={control} label="Confirm password" type="password" />
              <Button type="submit" variant="contained" size="large">Reset password</Button>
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
