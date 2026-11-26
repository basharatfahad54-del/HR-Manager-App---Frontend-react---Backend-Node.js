import { Box } from '@mui/material';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, PageSkeleton } from '../../components/common/States';
import { useApi } from '../../hooks/useApi';
import { employeeService } from '../../services/resources';
import { EmployeeForm } from './EmployeeForm';

export function EmployeeFormPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, refetch } = useApi(
    (signal) => (id ? employeeService.get(id, signal) : Promise.resolve(undefined)),
    [id],
    Boolean(id),
  );

  if (id && loading && !data) return <PageSkeleton />;
  if (id && error) return <ErrorState message={error} onRetry={() => void refetch()} />;

  return (
    <Box>
      <PageHeader
        title={id ? 'Edit employee' : 'Add employee'}
        subtitle={id ? 'Update employee personal and employment details' : 'Create a new employee record'}
      />
      <EmployeeForm employee={data ?? undefined} />
    </Box>
  );
}
