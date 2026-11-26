import {
  Alert,
  Box,
  Button,
  Chip,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import DownloadIcon from '@mui/icons-material/Download';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatCard } from '../../components/common/StatCard';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { useDebounce } from '../../hooks/useDebounce';
import { apiErrorMessage } from '../../services/apiClient';
import { attendanceService, employeeService, reportService } from '../../services/resources';
import type { Attendance } from '../../types';

function minutesToTime(minutes?: number | null) {
  if (!minutes) return '—';
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
function time(value: string | null) {
  return value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
}

export function AttendancePage() {
  const { hasPermission, user } = useAuth();
  const { showToast } = useToast();
  const [employeeId, setEmployeeId] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);
  const debouncedFrom = useDebounce(fromDate);
  const debouncedTo = useDebounce(toDate);

  const { data: employees } = useApi((signal) => employeeService.options().then((items) => {
    void signal;
    return items;
  }), []);
  const { data, loading, error, refetch } = useApi(
    (signal) => attendanceService.list(
      { employeeId: employeeId || undefined, status: status || undefined, fromDate: debouncedFrom || undefined, toDate: debouncedTo || undefined, page, limit },
      signal,
    ),
    [employeeId, status, debouncedFrom, debouncedTo, page, limit],
  );
  const { data: report, refetch: refetchReport } = useApi(
    (signal) => {
      void signal;
      return attendanceService.report({ fromDate: debouncedFrom || undefined, toDate: debouncedTo || undefined });
    },
    [debouncedFrom, debouncedTo],
  );

  const action = async (type: 'in' | 'out') => {
    setBusy(true);
    try {
      const result = type === 'in' ? await attendanceService.checkIn(employeeId || undefined) : await attendanceService.checkOut(employeeId || undefined);
      showToast(type === 'in' ? `Checked in at ${time(result.checkIn)}` : `Checked out at ${time(result.checkOut)}`);
      void refetch();
      void refetchReport();
    } catch (requestError) {
      showToast(apiErrorMessage(requestError, 'Attendance action failed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Attendance>[] = [
    { key: 'employeeName', label: 'Employee', minWidth: 170 },
    { key: 'employeeCode', label: 'Employee ID', minWidth: 120 },
    { key: 'date', label: 'Date', minWidth: 120, render: (row) => new Date(row.date).toLocaleDateString() },
    { key: 'checkIn', label: 'Check in', render: (row) => time(row.checkIn) },
    { key: 'checkOut', label: 'Check out', render: (row) => time(row.checkOut) },
    { key: 'workingMinutes', label: 'Hours', render: (row) => minutesToTime(row.workingMinutes) },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
  ];

  return (
    <Box>
      <PageHeader
        title="Attendance"
        subtitle="Track daily check-ins, check-outs and late arrivals"
        actions={
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={() => void reportService.downloadCsv('attendance', { fromDate: fromDate || undefined, toDate: toDate || undefined })}
          >
            Export CSV
          </Button>
        }
      />

      <SectionCard title="Quick actions" id="check-in" sx={{ mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <TextField
            select
            label="Employee"
            value={employeeId || (user?.employeeId ? 'self' : '')}
            onChange={(event) => setEmployeeId(event.target.value === 'self' ? '' : event.target.value)}
            sx={{ minWidth: 260 }}
            disabled={!hasPermission('attendance:write')}
          >
            {user?.employeeId && <MenuItem value="self">Myself ({user.firstName})</MenuItem>}
            {(employees ?? []).map((employee) => (
              <MenuItem key={employee.id} value={employee.id}>{employee.fullName} — {employee.employeeId}</MenuItem>
            ))}
          </TextField>
          <Button variant="contained" startIcon={<LoginIcon />} disabled={busy} onClick={() => void action('in')}>Check in</Button>
          <Button variant="outlined" startIcon={<LogoutIcon />} disabled={busy} onClick={() => void action('out')}>Check out</Button>
        </Stack>
      </SectionCard>

      <Box className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" mb={3}>
        <StatCard label="Total records" value={report?.summary?.totalRecords ?? 0} color="#2563eb" icon={<FactCheckIcon />} />
        <StatCard label="Present" value={report?.summary?.PRESENT ?? 0} color="#16a34a" icon={<CheckCircleIcon />} />
        <StatCard label="Late arrivals" value={report?.summary?.LATE ?? 0} color="#d97706" icon={<WarningAmberIcon />} />
        <StatCard label="Half days" value={report?.summary?.HALF_DAY ?? 0} color="#7c3aed" icon={<AccessTimeIcon />} />
      </Box>

      <Box className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" mb={3}>
        <TextField select label="Status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} fullWidth>
          <MenuItem value="">All statuses</MenuItem>
          {['PRESENT', 'LATE', 'HALF_DAY', 'ABSENT'].map((value) => <MenuItem key={value} value={value}>{value.replaceAll('_', ' ')}</MenuItem>)}
        </TextField>
        <TextField label="From date" type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        <TextField label="To date" type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        <Button variant="outlined" onClick={() => { setStatus(''); setFromDate(''); setToDate(''); setPage(1); }}>Clear filters</Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error} <Button size="small" onClick={() => void refetch()}>Retry</Button></Alert>}
      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(row) => row.id}
        loading={loading}
        page={page}
        limit={limit}
        total={data?.meta?.total ?? 0}
        onPageChange={setPage}
        onLimitChange={(next) => { setLimit(next); setPage(1); }}
        emptyMessage="No attendance records for this period"
      />

      {report?.byEmployee && report.byEmployee.length > 0 && (
        <Box mt={3}>
          <SectionCard title="Attendance summary by employee">
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {report.byEmployee.slice(0, 12).map((row) => (
                <Chip key={row.employeeId} label={`${row.name}: ${row.days} days / ${row.late} late`} size="small" variant="outlined" />
              ))}
            </Stack>
          </SectionCard>
        </Box>
      )}
    </Box>
  );
}
