import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import type { ReactNode } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { ErrorState, PageSkeleton } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { employeeService } from '../../services/resources';

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Box display="flex" justifyContent="space-between" gap={2} py={0.75}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600} textAlign="right">{value || '—'}</Typography>
    </Box>
  );
}

export function EmployeeDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { data, loading, error, refetch } = useApi((signal) => employeeService.get(id!, signal), [id]);

  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void refetch()} />;
  if (!data) return null;

  return (
    <Box>
      <PageHeader
        title={data.fullName}
        subtitle={`${data.designation} · ${data.employeeId}`}
        actions={
          <Stack direction="row" spacing={1}>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/employees')}>Back</Button>
            {hasPermission('employee:write') && (
              <Button variant="contained" startIcon={<EditOutlinedIcon />} onClick={() => navigate(`/employees/${data.id}/edit`)}>
                Edit employee
              </Button>
            )}
          </Stack>
        }
      />

      <Box className="grid gap-4 lg:grid-cols-3" mb={4}>
        <SectionCard sx={{ gridColumn: { lg: 'span 1' } }}>
          <Stack alignItems="center" spacing={1.5} py={1}>
            <Avatar src={data.photoUrl ?? undefined} alt={data.fullName} sx={{ width: 96, height: 96, fontSize: 32 }}>
              {data.firstName[0]}
              {data.lastName[0]}
            </Avatar>
            <Typography variant="h6">{data.fullName}</Typography>
            <Typography color="text.secondary" variant="body2">{data.designation}</Typography>
            <StatusChip status={data.status} />
            <Chip label={data.departmentName ?? 'Unassigned'} size="small" variant="outlined" />
          </Stack>
          <Divider sx={{ my: 2 }} />
          <Detail label="Employee ID" value={data.employeeId} />
          <Detail label="Email" value={data.email} />
          <Detail label="Phone" value={data.phone} />
          <Detail label="Reporting manager" value={data.reportingManagerName} />
        </SectionCard>

        <SectionCard title="Personal information" sx={{ gridColumn: { lg: 'span 2' } }}>
          <Box className="grid gap-x-6 sm:grid-cols-2">
            <Detail label="Gender" value={data.gender} />
            <Detail label="Date of birth" value={data.dateOfBirth ? new Date(data.dateOfBirth).toLocaleDateString() : null} />
            <Detail label="Address" value={data.address} />
            <Detail label="Joining date" value={new Date(data.joiningDate).toLocaleDateString()} />
            <Detail label="Employment type" value={data.employmentType?.replaceAll('_', ' ')} />
            <Detail label="Salary" value={data.salary ? `$${Number(data.salary).toLocaleString()}` : null} />
            <Detail label="Attendance records" value={data.attendanceRecords} />
            <Detail label="Leave requests" value={data.leaveRequests} />
          </Box>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" mb={1}>Leave balance this year</Typography>
          <List dense>
            {(data.leaveBalances ?? []).map((balance) => (
              <ListItem key={balance.id} divider>
                <ListItemText
                  primary={`${balance.type} leave`}
                  secondary={`${balance.used} used of ${balance.total} · ${balance.remaining} available`}
                />
              </ListItem>
            ))}
            {(data.leaveBalances ?? []).length === 0 && <ListItem><ListItemText primary="No leave balances recorded" /></ListItem>}
          </List>
          <Typography variant="subtitle2" mt={2} mb={1}>Reportees</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {(data.reportees ?? []).length === 0 && <Typography variant="body2" color="text.secondary">None</Typography>}
            {(data.reportees ?? []).map((reportee) => (
              <Chip key={reportee.id} label={reportee.fullName ?? `${reportee.firstName} ${reportee.lastName}`} size="small" />
            ))}
          </Stack>
        </SectionCard>
      </Box>
    </Box>
  );
}
