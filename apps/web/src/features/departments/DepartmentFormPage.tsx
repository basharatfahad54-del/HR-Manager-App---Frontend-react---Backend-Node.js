import { Box } from '@mui/material';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, PageSkeleton } from '../../components/common/States';
import { useApi } from '../../hooks/useApi';
import { departmentService } from '../../services/resources';
import { DepartmentForm } from './DepartmentForm';

export function DepartmentFormPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading, error, refetch } = useApi(
    (signal) => (id ? departmentService.get(id, signal) : Promise.resolve(undefined)),
    [id],
    Boolean(id),
  );

  if (id && loading && !data) return <PageSkeleton />;
  if (id && error) return <ErrorState message={error} onRetry={() => void refetch()} />;

  return (
    <Box>
      <PageHeader title={id ? 'Edit department' : 'Create department'} subtitle="Manage department details and manager assignment" />
      <DepartmentForm department={data ?? undefined} />
    </Box>
  );
}
