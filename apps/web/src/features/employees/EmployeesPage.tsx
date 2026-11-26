import {
  Alert,
  Avatar,
  Box,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { useDebounce } from '../../hooks/useDebounce';
import { apiErrorMessage } from '../../services/apiClient';
import { departmentService, employeeService } from '../../services/resources';
import type { Employee } from '../../types';

export function EmployeesPage() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [toDelete, setToDelete] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data: departments } = useApi((signal) => departmentService.list({ limit: 100 }, signal).then((r) => r.items), []);
  const {
    data,
    loading,
    error,
    refetch,
  } = useApi(
    (signal) =>
      employeeService.list(
        { q: debouncedSearch || undefined, departmentId: departmentId || undefined, status: status || undefined, page, limit, sort, order },
        signal,
      ),
    [debouncedSearch, departmentId, status, page, limit, sort, order],
  );

  const onSort = (key: string) => {
    if (sort === key) setOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
    else {
      setSort(key);
      setOrder('asc');
    }
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await employeeService.remove(toDelete.id);
      showToast('Employee deleted');
      setToDelete(null);
      void refetch();
    } catch (requestError) {
      showToast(apiErrorMessage(requestError, 'Could not delete employee'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<Employee>[] = [
    {
      key: 'employee',
      label: 'Employee',
      sortable: true,
      minWidth: 220,
      render: (row) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar src={row.photoUrl ?? undefined} alt={row.fullName} sx={{ width: 34, height: 34, fontSize: 13 }}>
            {row.firstName[0]}
            {row.lastName[0]}
          </Avatar>
          <Box>
            <strong>{row.fullName}</strong>
            <Box component="div" color="text.secondary" fontSize={12}>{row.employeeId}</Box>
          </Box>
        </Stack>
      ),
    },
    { key: 'email', label: 'Email', sortable: false, minWidth: 200 },
    { key: 'designation', label: 'Designation', sortable: true, minWidth: 160 },
    { key: 'departmentName', label: 'Department', minWidth: 140, render: (row) => row.departmentName ?? 'Unassigned' },
    { key: 'joiningDate', label: 'Joined', sortable: true, minWidth: 120, render: (row) => new Date(row.joiningDate).toLocaleDateString() },
    { key: 'status', label: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Stack direction="row" justifyContent="flex-end">
          <Tooltip title="View details">
            <IconButton size="small" onClick={(event) => { event.stopPropagation(); navigate(`/employees/${row.id}`); }}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {hasPermission('employee:write') && (
            <Tooltip title="Edit">
              <IconButton size="small" onClick={(event) => { event.stopPropagation(); navigate(`/employees/${row.id}/edit`); }}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {hasPermission('employee:delete') && (
            <Tooltip title="Delete">
              <IconButton size="small" color="error" onClick={(event) => { event.stopPropagation(); setToDelete(row); }}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Stack>
      ),
    },
  ];

  return (
    <Box data-testid="employees-page">
      <PageHeader
        title="Employees"
        subtitle="Search, filter and manage all employee records"
        actions={
          hasPermission('employee:write') ? (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/employees/new')}>
              Add employee
            </Button>
          ) : undefined
        }
      />

      <Box className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" mb={3} component="form" onSubmit={(event) => event.preventDefault()}>
        <TextField
          label="Search employees"
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          placeholder="Name, email, ID or designation"
          fullWidth
          inputProps={{ 'aria-label': 'Search employees' }}
        />
        <TextField
          select
          label="Department"
          value={departmentId}
          onChange={(event) => { setDepartmentId(event.target.value); setPage(1); }}
          fullWidth
        >
          <MenuItem value="">All departments</MenuItem>
          {(departments ?? []).map((department) => (
            <MenuItem key={department.id} value={department.id}>{department.name}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Status"
          value={status}
          onChange={(event) => { setStatus(event.target.value); setPage(1); }}
          fullWidth
        >
          <MenuItem value="">All statuses</MenuItem>
          {['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED'].map((value) => (
            <MenuItem key={value} value={value}>{value.replaceAll('_', ' ')}</MenuItem>
          ))}
        </TextField>
        <Button
          variant="outlined"
          onClick={() => { setSearch(''); setDepartmentId(''); setStatus(''); setPage(1); }}
        >
          Clear filters
        </Button>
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
        sort={sort}
        order={order}
        onSort={onSort}
        onPageChange={(next) => { setPage(next); void refetch(); }}
        onLimitChange={(next) => { setLimit(next); setPage(1); }}
        onRowClick={(row) => navigate(`/employees/${row.id}`)}
        emptyMessage="No employees match the current filters"
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee"
        message={`Are you sure you want to delete ${toDelete?.fullName ?? 'this employee'}? Attendance and leave records will also be removed.`}
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </Box>
  );
}
