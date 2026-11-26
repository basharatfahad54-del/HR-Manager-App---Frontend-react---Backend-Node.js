import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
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
import { StatCard } from '../../components/common/StatCard';
import { DataTable, type Column } from '../../components/tables/DataTable';
import BusinessIcon from '@mui/icons-material/Business';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { useDebounce } from '../../hooks/useDebounce';
import { apiErrorMessage } from '../../services/apiClient';
import { dashboardService, departmentService } from '../../services/resources';
import type { Department } from '../../types';

export function DepartmentsPage() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [toDelete, setToDelete] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, refetch } = useApi(
    (signal) => departmentService.list({ q: debounced || undefined, page, limit, sort, order }, signal),
    [debounced, page, limit, sort, order],
  );
  const { data: dashboard } = useApi((signal) => dashboardService.get(signal), []);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await departmentService.remove(toDelete.id);
      showToast('Department deleted');
      setToDelete(null);
      void refetch();
    } catch (requestError) {
      showToast(apiErrorMessage(requestError, 'Could not delete department'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<Department>[] = [
    {
      key: 'name',
      label: 'Department',
      sortable: true,
      minWidth: 200,
      render: (row) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 13 }}>
            {row.name.slice(0, 2).toUpperCase()}
          </Avatar>
          <Box>
            <strong>{row.name}</strong>
            <Box component="div" color="text.secondary" fontSize={12}>{row.code}</Box>
          </Box>
        </Stack>
      ),
    },
    { key: 'description', label: 'Description', render: (row) => row.description ?? '—', minWidth: 240 },
    { key: 'managerName', label: 'Manager', render: (row) => row.managerName ?? 'Unassigned' },
    { key: 'employeeCount', label: 'Employees', render: (row) => <Chip label={row.employeeCount} size="small" color="primary" variant="outlined" /> },
    { key: 'createdAt', label: 'Created', sortable: true, render: (row) => new Date(row.createdAt).toLocaleDateString() },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <Stack direction="row" justifyContent="flex-end">
          <Tooltip title="View details">
            <IconButton size="small" onClick={(event) => { event.stopPropagation(); navigate(`/departments/${row.id}`); }}>
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {hasPermission('department:write') && (
            <Tooltip title="Edit">
              <IconButton size="small" onClick={(event) => { event.stopPropagation(); navigate(`/departments/${row.id}/edit`); }}>
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          {hasPermission('department:delete') && (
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
    <Box>
      <PageHeader
        title="Departments"
        subtitle="Organise teams, assign managers and track headcount"
        actions={hasPermission('department:write') ? (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/departments/new')}>Create department</Button>
        ) : undefined}
      />

      <Box className="grid gap-4 sm:grid-cols-2" mb={3}>
        <StatCard label="Total departments" value={dashboard?.stats.totalDepartments ?? 0} icon={<BusinessIcon />} />
        <StatCard label="Total employees" value={dashboard?.stats.totalEmployees ?? 0} icon={<PeopleOutlineIcon />} color="#16a34a" />
      </Box>

      <TextField
        label="Search departments"
        value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }}
        fullWidth
        sx={{ maxWidth: 380, mb: 2 }}
        inputProps={{ 'aria-label': 'Search departments' }}
      />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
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
        onSort={(key) => {
          if (sort === key) setOrder((current) => (current === 'asc' ? 'desc' : 'asc'));
          else { setSort(key); setOrder('asc'); }
          setPage(1);
        }}
        onPageChange={setPage}
        onLimitChange={(next) => { setLimit(next); setPage(1); }}
        onRowClick={(row) => navigate(`/departments/${row.id}`)}
        emptyMessage="No departments match your search"
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete department"
        message={`Delete ${toDelete?.name ?? 'this department'}? Employees will be marked as unassigned.`}
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </Box>
  );
}
