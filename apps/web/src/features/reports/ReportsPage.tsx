import { Alert, Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { useState } from 'react';
import { BarChartCard, LineChartCard, PieChartCard } from '../../components/charts/Charts';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { DataTable, type Column } from '../../components/tables/DataTable';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { apiErrorMessage } from '../../services/apiClient';
import { reportService } from '../../services/resources';
import type { ReportData } from '../../types';

const types = [
  { value: 'employees', label: 'Employee distribution' },
  { value: 'departments', label: 'Department distribution' },
  { value: 'attendance', label: 'Attendance report' },
  { value: 'leaves', label: 'Leave report' },
  { value: 'joining', label: 'Employee joining report' },
];

type GenericRow = Record<string, unknown>;

export function ReportsPage() {
  const { showToast } = useToast();
  const [type, setType] = useState('employees');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const { data, loading, error, refetch } = useApi(
    (signal) => {
      void signal;
      return reportService.get(type, {
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        departmentId: departmentId || undefined,
      });
    },
    [type, fromDate, toDate, departmentId],
  );

  const distribution = (items: Array<{ name: string; count: number }> | undefined) =>
    (items ?? []).map((item) => ({ name: item.name, count: item.count }));

  const statusDistribution = (items: ReportData['byStatus']) =>
    (items ?? []).map((item) => ({ name: 'name' in item ? item.name : item.status, count: item.count }));

  const tableRows: GenericRow[] =
    type === 'employees'
      ? [
          ...distribution(data?.byDepartment).map((item) => ({ section: 'Department', name: item.name, count: item.count })),
          ...statusDistribution(data?.byStatus).map((item) => ({ section: 'Status', name: item.name, count: item.count })),
          ...distribution(data?.byEmploymentType).map((item) => ({ section: 'Employment', name: item.name, count: item.count })),
        ]
      : type === 'departments'
        ? ((data as unknown as GenericRow[]) ?? [])
        : type === 'attendance'
          ? (data?.records ?? []) as unknown as GenericRow[]
          : type === 'leaves'
            ? (data?.requests ?? []) as unknown as GenericRow[]
            : (data?.employees ?? []) as unknown as GenericRow[];

  const columns: Column<GenericRow>[] =
    type === 'employees'
      ? [
          { key: 'section', label: 'Category' },
          { key: 'name', label: 'Name' },
          { key: 'count', label: 'Count' },
        ]
      : type === 'attendance'
        ? [
            { key: 'employeeName', label: 'Employee' },
            { key: 'date', label: 'Date', render: (row) => row.date ? new Date(String(row.date)).toLocaleDateString() : '—' },
            { key: 'status', label: 'Status' },
            { key: 'workingMinutes', label: 'Minutes' },
          ]
        : type === 'leaves'
          ? [
              { key: 'employeeName', label: 'Employee' },
              { key: 'type', label: 'Type' },
              { key: 'days', label: 'Days' },
              { key: 'status', label: 'Status' },
            ]
          : Object.keys(tableRows[0] ?? { name: 'Name', employeeCount: 'Employees' }).slice(0, 6).map((key) => ({
              key,
              label: key.replaceAll(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase()),
            }));

  return (
    <Box>
      <PageHeader
        title="Reports"
        subtitle="Analyse workforce distribution, attendance, leave and hiring trends"
        actions={
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={() => void reportService.downloadCsv(type, { fromDate: fromDate || undefined, toDate: toDate || undefined, departmentId: departmentId || undefined }).catch((error) => showToast(apiErrorMessage(error), 'error'))}
          >
            Export CSV
          </Button>
        }
      />

      <Box className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" mb={3}>
        <TextField select label="Report type" value={type} onChange={(event) => setType(event.target.value)} fullWidth>
          {types.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
        </TextField>
        <TextField label="From date" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        <TextField label="To date" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} fullWidth />
        <TextField label="Department ID" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} fullWidth placeholder="Optional filter" />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error} <Button size="small" onClick={() => void refetch()}>Retry</Button></Alert>}

      <Box className="grid gap-4 lg:grid-cols-3" mb={4}>
        {type === 'employees' && (
          <>
            <BarChartCard title="By department" data={distribution(data?.byDepartment)} height={260} />
            <PieChartCard title="By status" data={statusDistribution(data?.byStatus)} height={260} />
            <BarChartCard title="By employment type" data={distribution(data?.byEmploymentType)} height={260} />
          </>
        )}
        {type === 'departments' && (
          <Box className="lg:col-span-3">
            <BarChartCard
              title="Employees per department"
              data={(data as unknown as Array<{ name: string; employeeCount: number }> ?? []).map((row) => ({ name: row.name, count: row.employeeCount }))}
              height={320}
            />
          </Box>
        )}
        {type === 'attendance' && (
          <>
            <PieChartCard
              title="Attendance status"
              data={statusDistribution(data?.byStatus)}
              xKey="name"
              yKey="count"
            />
            <BarChartCard
              title="Working days by employee"
              data={(data?.byEmployee ?? []).slice(0, 10).map((row) => ({ name: row.name, count: row.days }))}
              height={280}
            />
            <SectionCard title="Summary">
              <Stack spacing={1}>
                {Object.entries(data?.summary ?? {}).map(([key, value]) => (
                  <Stack key={key} direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">{key}</Typography>
                    <Typography variant="body2" fontWeight={700}>{value}</Typography>
                  </Stack>
                ))}
              </Stack>
            </SectionCard>
          </>
        )}
        {type === 'leaves' && (
          <>
            <BarChartCard
              title="Days by leave type"
              data={(data?.byType ?? []).map((row) => ({ name: row.type, count: row.days }))}
              height={280}
            />
            <PieChartCard
              title="Requests by status"
              data={statusDistribution(data?.byStatus)}
              xKey="name"
              yKey="count"
            />
            <LineChartCard
              title="Leave days by month"
              data={(data?.byMonth ?? []).map((row) => ({ month: row.month, employees: row.days ?? 0 }))}
              yKey="employees"
              height={280}
            />
          </>
        )}
        {type === 'joining' && (
          <Box className="lg:col-span-3">
            <LineChartCard
              title="New hires by month"
              data={(data?.byMonth ?? []).map((row) => ({ month: row.month, employees: row.count ?? 0 }))}
              height={320}
            />
          </Box>
        )}
      </Box>

      <SectionCard title="Report details" action={<Typography variant="caption" color="text.secondary">{tableRows.length} rows</Typography>}>
        <DataTable
          columns={columns}
          rows={tableRows}
          rowKey={(row, index) => String(row.id ?? row.employeeId ?? `${type}-${index}`)}
          loading={loading}
          emptyMessage="No data available for the selected filters"
        />
      </SectionCard>
    </Box>
  );
}
