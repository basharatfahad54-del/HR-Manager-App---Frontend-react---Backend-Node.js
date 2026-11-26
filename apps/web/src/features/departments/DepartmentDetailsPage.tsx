import { Avatar, Box, Button, Chip, List, ListItem, ListItemAvatar, ListItemText, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { ErrorState, PageSkeleton } from '../../components/common/States';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { departmentService } from '../../services/resources';

export function DepartmentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { data, loading, error, refetch } = useApi((signal) => departmentService.get(id!, signal), [id]);

  if (loading && !data) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void refetch()} />;
  if (!data) return null;

  return (
    <Box>
      <PageHeader
        title={data.name}
        subtitle={`${data.code} · ${data.employeeCount} employees`}
        actions={
          <Stack direction="row" spacing={1}>
            <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/departments')}>Back</Button>
            {hasPermission('department:write') && (
              <Button variant="contained" startIcon={<EditOutlinedIcon />} onClick={() => navigate(`/departments/${data.id}/edit`)}>
                Edit department
              </Button>
            )}
          </Stack>
        }
      />

      <Box className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Department information">
          <Stack spacing={1.5}>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Code</Typography>
              <Typography variant="body2" fontWeight={600}>{data.code}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Manager</Typography>
              <Typography variant="body2" fontWeight={600}>{data.managerName ?? 'Unassigned'}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Created</Typography>
              <Typography variant="body2" fontWeight={600}>{new Date(data.createdAt).toLocaleDateString()}</Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" mt={1}>{data.description ?? 'No description provided.'}</Typography>
          </Stack>
        </SectionCard>

        <SectionCard title={`Employees (${data.employees?.length ?? 0})`} sx={{ gridColumn: { lg: 'span 2' } }}>
          <List dense>
            {(data.employees ?? []).map((employee) => (
              <ListItem key={employee.id} divider>
                <ListItemAvatar>
                  <Avatar src={employee.photoUrl ?? undefined} sx={{ width: 34, height: 34, fontSize: 13 }}>
                    {employee.firstName[0]}
                    {employee.lastName[0]}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={`${employee.firstName} ${employee.lastName}`}
                  secondary={`${employee.designation} · ${employee.email}`}
                />
                <Chip label={employee.status} size="small" variant="outlined" />
              </ListItem>
            ))}
            {(data.employees ?? []).length === 0 && (
              <ListItem><ListItemText primary="No employees are assigned to this department" /></ListItem>
            )}
          </List>
        </SectionCard>
      </Box>
    </Box>
  );
}
