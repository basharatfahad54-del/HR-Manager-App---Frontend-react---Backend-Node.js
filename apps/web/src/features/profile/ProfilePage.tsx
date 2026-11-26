import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { RHFController, RHFSelect, RHFTextField } from '../../components/forms/FormFields';
import { PhotoUpload } from '../../components/forms/PhotoUpload';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { apiErrorMessage } from '../../services/apiClient';
import { authService } from '../../services/auth.service';
import { profileService } from '../../services/resources';
import type { Attendance, LeaveRequest } from '../../types';

const profileSchema = z.object({
  phone: z.string().optional(),
  address: z.string().optional(),
  photoUrl: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', '']).optional(),
  dateOfBirth: z.string().optional(),
});
type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password'), newPassword: z.string().min(8, 'At least 8 characters'), confirm: z.string().min(1) })
  .refine((values) => values.newPassword === values.confirm, { path: ['confirm'], message: 'Passwords do not match' });
type PasswordValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { data: profile, loading, refetch } = useApi((signal) => {
    void signal;
    return profileService.get();
  }, []);
  const { data: attendance } = useApi((signal) => {
    void signal;
    return profileService.attendance();
  }, []);
  const { data: leaves } = useApi((signal) => {
    void signal;
    return profileService.leaves();
  }, []);
  const { data: balances } = useApi((signal) => {
    void signal;
    return profileService.balances();
  }, []);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { phone: '', address: '', photoUrl: '', gender: '', dateOfBirth: '' },
  });
  const passwordForm = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });

  useEffect(() => {
    if (!profile) return;
    profileForm.reset({
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      photoUrl: profile.photoUrl ?? '',
      gender: profile.gender ?? '',
      dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : '',
    });
  }, [profile, profileForm]);

  const saveProfile = profileForm.handleSubmit(async (values) => {
    setError(null);
    try {
      await profileService.update({
        ...values,
        gender: values.gender || null,
        dateOfBirth: values.dateOfBirth ? new Date(`${values.dateOfBirth}T00:00:00.000Z`).toISOString() : null,
      });
      showToast('Profile updated');
      void refetch();
      void refreshUser().catch(() => undefined);
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not update profile'));
    }
  });

  const changePassword = passwordForm.handleSubmit(async (values) => {
    setError(null);
    try {
      await authService.changePassword(values.currentPassword, values.newPassword);
      showToast('Password changed successfully');
      passwordForm.reset();
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not change password'));
    }
  });

  const attendanceColumns: Column<Attendance>[] = [
    { key: 'date', label: 'Date', render: (row) => new Date(row.date).toLocaleDateString() },
    { key: 'checkIn', label: 'Check in', render: (row) => row.checkIn ? new Date(row.checkIn).toLocaleTimeString() : '—' },
    { key: 'checkOut', label: 'Check out', render: (row) => row.checkOut ? new Date(row.checkOut).toLocaleTimeString() : '—' },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  ];
  const leaveColumns: Column<LeaveRequest>[] = [
    { key: 'type', label: 'Type' },
    { key: 'startDate', label: 'From', render: (row) => new Date(row.startDate).toLocaleDateString() },
    { key: 'endDate', label: 'To', render: (row) => new Date(row.endDate).toLocaleDateString() },
    { key: 'days', label: 'Days' },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  ];

  return (
    <Box>
      <PageHeader title="My profile" subtitle="Manage your personal information and account security" />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <Avatar src={profile?.photoUrl ?? user?.photoUrl ?? undefined} sx={{ width: 72, height: 72, fontSize: 24 }}>
              {(profile?.firstName ?? user?.firstName ?? 'U')[0]}
              {(profile?.lastName ?? user?.lastName ?? '')[0]}
            </Avatar>
            <Box flex={1}>
              <Typography variant="h6">{profile?.fullName ?? user?.email}</Typography>
              <Typography color="text.secondary" variant="body2">{profile?.designation}</Typography>
              <Stack direction="row" spacing={1} mt={1} flexWrap="wrap">
                <Chip label={profile?.department?.name ?? 'No department'} size="small" />
                <Chip label={user?.role.replaceAll('_', ' ')} size="small" variant="outlined" />
                {profile?.status && <StatusChip status={profile.status} />}
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Tabs value={tab} onChange={(_event, value) => setTab(value)} sx={{ mb: 2 }} variant="scrollable">
        <Tab label="Personal information" />
        <Tab label="Security" />
        <Tab label="Attendance history" />
        <Tab label="Leave history" />
      </Tabs>

      {tab === 0 && (
        <Box component="form" onSubmit={saveProfile} noValidate>
          <SectionCard title="Contact details">
            <Box className="grid gap-x-4 sm:grid-cols-2">
              <RHFTextField name="phone" control={profileForm.control} label="Phone" />
              <RHFController<ProfileValues> name="photoUrl" control={profileForm.control}>
                {({ value, onChange, onBlur, error }) => (
                  <PhotoUpload
                    value={typeof value === 'string' ? value : null}
                    onChange={onChange}
                    onBlur={onBlur}
                    employeeId={profile?.id}
                    error={error}
                    onUploaded={() => void refreshUser().catch(() => undefined)}
                  />
                )}
              </RHFController>
              <RHFSelect
                name="gender"
                control={profileForm.control}
                label="Gender"
                emptyOption="Not specified"
                options={[
                  { value: 'MALE', label: 'Male' },
                  { value: 'FEMALE', label: 'Female' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
              <RHFTextField name="dateOfBirth" control={profileForm.control} label="Date of birth" type="date" slotProps={{ inputLabel: { shrink: true } }} />
              <RHFTextField name="address" control={profileForm.control} label="Address" multiline minRows={3} sx={{ gridColumn: { sm: 'span 2' } }} />
            </Box>
            <Button type="submit" variant="contained" startIcon={<SaveIcon />} sx={{ mt: 2 }} disabled={loading}>Save changes</Button>
          </SectionCard>
          <Box mt={3}>
            <SectionCard title="Employment details">
              <Stack spacing={1}>
                {[
                  ['Employee ID', profile?.employeeId],
                  ['Email', profile?.email],
                  ['Department', profile?.department?.name],
                  ['Designation', profile?.designation],
                  ['Joining date', profile?.joiningDate ? new Date(profile.joiningDate).toLocaleDateString() : null],
                  ['Reporting manager', profile?.reportingManager],
                ].map(([label, value]) => (
                  <Box key={label} display="flex" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">{label}</Typography>
                    <Typography variant="body2" fontWeight={600}>{value ?? '—'}</Typography>
                  </Box>
                ))}
              </Stack>
            </SectionCard>
          </Box>
        </Box>
      )}

      {tab === 1 && (
        <Box component="form" onSubmit={changePassword} noValidate>
          <SectionCard title="Change password">
            <Box className="grid gap-2 sm:grid-cols-2" sx={{ maxWidth: 620 }}>
              <RHFTextField name="currentPassword" control={passwordForm.control} label="Current password" type="password" />
              <RHFTextField name="newPassword" control={passwordForm.control} label="New password" type="password" />
              <RHFTextField name="confirm" control={passwordForm.control} label="Confirm new password" type="password" />
            </Box>
            <Button type="submit" variant="contained" sx={{ mt: 2 }}>Change password</Button>
          </SectionCard>
        </Box>
      )}

      {tab === 2 && (
        <SectionCard title="My attendance">
          <DataTable columns={attendanceColumns} rows={attendance?.items ?? []} rowKey={(row) => row.id} emptyMessage="No attendance records yet" />
        </SectionCard>
      )}

      {tab === 3 && (
        <Box className="grid gap-4 lg:grid-cols-3">
          <SectionCard title="Leave balances">
            <Stack spacing={1.5}>
              {(balances ?? []).map((balance) => (
                <Box key={balance.id}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2">{balance.type}</Typography>
                    <Typography variant="body2" fontWeight={700}>{balance.remaining} / {balance.total}</Typography>
                  </Stack>
                  <Chip label={`${balance.used} used`} size="small" variant="outlined" sx={{ mt: 0.5 }} />
                  <Divider sx={{ mt: 1 }} />
                </Box>
              ))}
            </Stack>
          </SectionCard>
          <SectionCard title="My leave history" sx={{ gridColumn: { lg: 'span 2' } }}>
            <DataTable columns={leaveColumns} rows={leaves?.items ?? []} rowKey={(row) => row.id} emptyMessage="No leave requests yet" />
          </SectionCard>
        </Box>
      )}
    </Box>
  );
}
