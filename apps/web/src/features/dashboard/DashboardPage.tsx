import {
  Avatar,
  Box,
  Chip,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import Groups2Icon from '@mui/icons-material/Groups2';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import BusinessIcon from '@mui/icons-material/Business';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import { formatDistanceToNow } from 'date-fns';
import { BarChartCard, LineChartCard, PieChartCard } from '../../components/charts/Charts';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { ErrorState, PageSkeleton } from '../../components/common/States';
import { StatCard } from '../../components/common/StatCard';
import { useApi } from '../../hooks/useApi';
import { dashboardService } from '../../services/resources';

export function DashboardPage() {
  const { data, loading, error, refetch } = useApi((signal) => dashboardService.get(signal), []);

  if (loading && !data) return <PageSkeleton />;
  if (error && !data) return <ErrorState message={error} onRetry={() => void refetch()} />;
  if (!data) return null;

  const stats = data.stats;
  const cards = [
    { label: 'Total employees', value: stats.totalEmployees, icon: <Groups2Icon />, color: '#2563eb', caption: 'All registered employees' },
    { label: 'Active employees', value: stats.activeEmployees, icon: <HowToRegIcon />, color: '#16a34a', caption: 'Currently employed' },
    { label: 'Inactive employees', value: stats.inactiveEmployees, icon: <PersonOffIcon />, color: '#64748b', caption: 'Not currently active' },
    { label: 'Departments', value: stats.totalDepartments, icon: <BusinessIcon />, color: '#7c3aed', caption: 'Organisational units' },
    { label: 'New employees', value: stats.newEmployees, icon: <PersonAddAltIcon />, color: '#0ea5e9', caption: 'Joined in last 30 days' },
    { label: 'Employees on leave', value: stats.employeesOnLeave, icon: <EventBusyIcon />, color: '#d97706', caption: 'On leave today' },
  ];

  return (
    <Box data-testid="dashboard-page">
      <PageHeader
        title="Dashboard"
        subtitle="A live overview of your workforce, attendance and leave activity"
      />

      <Box className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" mb={4}>
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </Box>

      <Box className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3" mb={4}>
        <LineChartCard title="Employee growth (6 months)" data={data.growth} xKey="month" yKey="employees" />
        <BarChartCard title="Employees by department" data={data.departmentStats.map((stat) => ({ name: stat.departmentName, count: stat.count }))} />
        <PieChartCard
          title="Workforce breakdown"
          data={[
            { name: 'Active', count: stats.activeEmployees },
            { name: 'Inactive', count: stats.inactiveEmployees },
            { name: 'On leave', count: stats.employeesOnLeave },
          ]}
        />
      </Box>

      <Box className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Recent activity" sx={{ gridColumn: { lg: 'span 2' } }}>
          <List dense>
            {data.recentActivities.length === 0 && (
              <ListItem>
                <ListItemText primary="No recent activity recorded" />
              </ListItem>
            )}
            {data.recentActivities.map((activity) => (
              <ListItem key={activity.id} divider>
                <ListItemAvatar>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 12 }}>
                    {activity.action.slice(0, 2)}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={activity.description}
                  secondary={`${activity.entity} · ${formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}`}
                />
                <Chip label={activity.action} size="small" variant="outlined" />
              </ListItem>
            ))}
          </List>
        </SectionCard>
        <SectionCard title="Today at a glance">
          <Stack spacing={2}>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Check-ins recorded</Typography>
              <Typography fontWeight={700}>{stats.todayAttendance}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Pending leave requests</Typography>
              <Typography fontWeight={700}>{stats.pendingLeaves}</Typography>
            </Box>
            <Box display="flex" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">Employees on approved leave</Typography>
              <Typography fontWeight={700}>{stats.employeesOnLeave}</Typography>
            </Box>
          </Stack>
        </SectionCard>
      </Box>
    </Box>
  );
}
