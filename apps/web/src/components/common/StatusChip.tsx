import { Chip } from '@mui/material';

const palette: Record<string, { color: 'success' | 'warning' | 'error' | 'info' | 'default' | 'secondary'; label: string }> = {
  ACTIVE: { color: 'success', label: 'Active' },
  INACTIVE: { color: 'default', label: 'Inactive' },
  ON_LEAVE: { color: 'warning', label: 'On leave' },
  TERMINATED: { color: 'error', label: 'Terminated' },
  PRESENT: { color: 'success', label: 'Present' },
  LATE: { color: 'warning', label: 'Late' },
  HALF_DAY: { color: 'info', label: 'Half day' },
  ABSENT: { color: 'error', label: 'Absent' },
  PENDING: { color: 'warning', label: 'Pending' },
  APPROVED: { color: 'success', label: 'Approved' },
  REJECTED: { color: 'error', label: 'Rejected' },
  CANCELLED: { color: 'default', label: 'Cancelled' },
  FULL_TIME: { color: 'info', label: 'Full time' },
  PART_TIME: { color: 'secondary', label: 'Part time' },
  CONTRACT: { color: 'secondary', label: 'Contract' },
  INTERN: { color: 'info', label: 'Intern' },
};

export function StatusChip({ status }: { status: string }) {
  const config = palette[status] ?? { color: 'default' as const, label: status.replaceAll('_', ' ') };
  return <Chip size="small" color={config.color} label={config.label} variant="outlined" />;
}
