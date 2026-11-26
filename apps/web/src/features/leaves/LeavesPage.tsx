import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import BeachAccessIcon from '@mui/icons-material/BeachAccess';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { RHFSelect, RHFTextField } from '../../components/forms/FormFields';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatCard } from '../../components/common/StatCard';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { apiErrorMessage } from '../../services/apiClient';
import { leaveService, reportService } from '../../services/resources';
import type { LeaveRequest } from '../../types';

const applySchema = z
  .object({
    type: z.enum(['ANNUAL', 'SICK', 'CASUAL']),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    reason: z.string().trim().min(5, 'Please provide at least 5 characters'),
  })
  .refine((values) => new Date(values.endDate) >= new Date(values.startDate), {
    path: ['endDate'],
    message: 'End date must be after start date',
  });
type ApplyValues = z.infer<typeof applySchema>;

export function LeavesPage() {
  const { hasPermission, user } = useAuth();
  const { showToast } = useToast();
  const [applyOpen, setApplyOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<LeaveRequest | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);

  const { control, handleSubmit, reset } = useForm<ApplyValues>({
    resolver: zodResolver(applySchema),
    defaultValues: { type: 'CASUAL', startDate: '', endDate: '', reason: '' },
  });

  const { data, loading, error, refetch } = useApi(
    (signal) => leaveService.list({ status: status || undefined, type: type || undefined, page, limit }, signal),
    [status, type, page, limit],
  );
  const { data: balances, refetch: refetchBalances } = useApi(
    (signal) => {
      void signal;
      return leaveService.balances();
    },
    [],
  );

  const myBalances = (balances ?? []).filter((balance) => balance.employeeId === user?.employeeId);
  const visibleBalances = hasPermission('leave:approve') ? (balances ?? []).slice(0, 6) : myBalances;

  const submitApplication = handleSubmit(async (values) => {
    setBusy(true);
    try {
      await leaveService.apply({
        type: values.type,
        startDate: `${values.startDate}T00:00:00.000Z`,
        endDate: `${values.endDate}T00:00:00.000Z`,
        reason: values.reason,
      });
      showToast('Leave request submitted');
      setApplyOpen(false);
      reset();
      void refetch();
      void refetchBalances();
    } catch (requestError) {
      showToast(apiErrorMessage(requestError, 'Could not submit leave request'), 'error');
    } finally {
      setBusy(false);
    }
  });

  const submitReview = async (status: 'APPROVED' | 'REJECTED') => {
    if (!reviewTarget) return;
    setBusy(true);
    try {
      await leaveService.review(reviewTarget.id, status, reviewNote || undefined);
      showToast(`Leave request ${status.toLowerCase()}`);
      setReviewTarget(null);
      setReviewNote('');
      void refetch();
      void refetchBalances();
    } catch (requestError) {
      showToast(apiErrorMessage(requestError, 'Could not review leave request'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<LeaveRequest>[] = [
    { key: 'employeeName', label: 'Employee', minWidth: 170 },
    { key: 'type', label: 'Type', render: (row) => row.type },
    {
      key: 'period',
      label: 'Period',
      minWidth: 190,
      render: (row) => `${new Date(row.startDate).toLocaleDateString()} – ${new Date(row.endDate).toLocaleDateString()} (${row.days}d)`,
    },
    { key: 'reason', label: 'Reason', minWidth: 200, render: (row) => row.reason },
    { key: 'status', label: 'Status', render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
          {hasPermission('leave:approve') && row.status === 'PENDING' && (
            <>
              <Button size="small" color="success" startIcon={<CheckCircleOutlineIcon />} onClick={(event) => { event.stopPropagation(); setReviewTarget(row); }}>
                Approve
              </Button>
              <Button size="small" color="error" startIcon={<CancelOutlinedIcon />} onClick={(event) => { event.stopPropagation(); setReviewTarget(row); }}>
                Reject
              </Button>
            </>
          )}
          {row.status === 'PENDING' && !hasPermission('leave:approve') && row.employeeId === user?.employeeId && (
            <Button size="small" variant="outlined" onClick={(event) => { event.stopPropagation(); void leaveService.cancel(row.id).then(() => { showToast('Request cancelled'); void refetch(); }).catch((e) => showToast(apiErrorMessage(e), 'error')); }}>
              Cancel
            </Button>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Leave management"
        subtitle="Submit, review and track leave requests and balances"
        actions={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" startIcon={<DownloadIcon />} onClick={() => void reportService.downloadCsv('leaves', {})}>Export CSV</Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setApplyOpen(true)}>Apply for leave</Button>
          </Stack>
        }
      />

      <Box className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" mb={3}>
        <StatCard label="Pending requests" value={data?.items.filter((item) => item.status === 'PENDING').length ?? 0} color="#d97706" icon={<PendingActionsIcon />} />
        <StatCard label="Approved (page)" value={data?.items.filter((item) => item.status === 'APPROVED').length ?? 0} color="#16a34a" icon={<EventAvailableIcon />} />
        <StatCard label="My available days" value={myBalances.reduce((sum, balance) => sum + balance.remaining, 0)} color="#2563eb" icon={<BeachAccessIcon />} />
      </Box>

      <Box className="grid gap-4 lg:grid-cols-3" mb={3}>
        <SectionCard title="Leave balances" sx={{ gridColumn: { lg: 'span 1' } }}>
          <Stack spacing={1}>
            {visibleBalances.map((balance) => (
              <Stack key={balance.id} direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" fontWeight={600}>{balance.type} leave</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {hasPermission('leave:approve') ? balance.employeeName : balance.year}
                  </Typography>
                </Box>
                <Chip label={`${balance.remaining}/${balance.total}`} size="small" color={balance.remaining > 3 ? 'success' : 'warning'} variant="outlined" />
              </Stack>
            ))}
            {visibleBalances.length === 0 && <Typography variant="body2" color="text.secondary">No balances found</Typography>}
          </Stack>
        </SectionCard>
        <Box className="lg:col-span-2">
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box className="grid gap-3 sm:grid-cols-2" mb={2}>
            <TextField select label="Status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} fullWidth>
              <MenuItem value="">All statuses</MenuItem>
              {['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}
            </TextField>
            <TextField select label="Leave type" value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} fullWidth>
              <MenuItem value="">All types</MenuItem>
              {['ANNUAL', 'SICK', 'CASUAL'].map((value) => <MenuItem key={value} value={value}>{value}</MenuItem>)}
            </TextField>
          </Box>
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
            emptyMessage="No leave requests found"
          />
        </Box>
      </Box>

      <Dialog open={applyOpen} onClose={() => setApplyOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={submitApplication} noValidate>
          <DialogTitle>Apply for leave</DialogTitle>
          <DialogContent>
            <Box className="grid gap-2 sm:grid-cols-2" mt={1}>
              <RHFSelect
                name="type"
                control={control}
                label="Leave type"
                options={[
                  { value: 'ANNUAL', label: 'Annual' },
                  { value: 'SICK', label: 'Sick' },
                  { value: 'CASUAL', label: 'Casual' },
                ]}
              />
              <RHFTextField name="reason" control={control} label="Reason" />
              <RHFTextField name="startDate" control={control} label="Start date" type="date" slotProps={{ inputLabel: { shrink: true } }} />
              <RHFTextField name="endDate" control={control} label="End date" type="date" slotProps={{ inputLabel: { shrink: true } }} />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setApplyOpen(false)} disabled={busy}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>{busy ? 'Submitting…' : 'Submit request'}</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Review leave request</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={1}>
            {reviewTarget?.employeeName} · {reviewTarget?.type} · {reviewTarget?.days} days
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>{reviewTarget?.reason}</Typography>
          <TextField
            label="Review note (optional)"
            fullWidth
            multiline
            minRows={2}
            value={reviewNote}
            onChange={(event) => setReviewNote(event.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setReviewTarget(null)} disabled={busy}>Cancel</Button>
          <Button color="error" onClick={() => void submitReview('REJECTED')} disabled={busy}>Reject</Button>
          <Button variant="contained" onClick={() => void submitReview('APPROVED')} disabled={busy}>Approve</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
