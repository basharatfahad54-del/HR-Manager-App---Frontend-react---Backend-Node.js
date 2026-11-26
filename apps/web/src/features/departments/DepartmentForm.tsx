import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardContent, Stack } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { RHFSelect, RHFTextField } from '../../components/forms/FormFields';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage } from '../../services/apiClient';
import { departmentService, employeeService } from '../../services/resources';
import type { Department } from '../../types';

const schema = z.object({
  code: z.string().optional(),
  name: z.string().trim().min(2, 'Department name is required'),
  description: z.string().optional(),
  managerId: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export function DepartmentForm({ department }: { department?: Department }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: managers } = useApi((signal) => employeeService.options().then((items) => {
    void signal;
    return items;
  }), []);
  const [serverError, setServerError] = useState<string | null>(null);
  const { control, handleSubmit, reset, formState: { isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', name: '', description: '', managerId: '' },
  });

  useEffect(() => {
    if (!department) return;
    reset({
      code: department.code,
      name: department.name,
      description: department.description ?? '',
      managerId: department.managerId ?? '',
    });
  }, [department, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const payload = {
      code: values.code || undefined,
      name: values.name,
      description: values.description || null,
      managerId: values.managerId || null,
    };
    try {
      if (department) {
        await departmentService.update(department.id, payload);
        showToast('Department updated successfully');
        navigate(`/departments/${department.id}`);
      } else {
        const created = await departmentService.create(payload);
        showToast('Department created successfully');
        navigate(`/departments/${created.id}`);
      }
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Could not save department'));
    }
  });

  return (
    <Card component="form" onSubmit={onSubmit} noValidate>
      <CardContent sx={{ p: 3 }}>
        {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
        <Box className="grid gap-x-4 md:grid-cols-2">
          <RHFTextField name="name" control={control} label="Department name" />
          <RHFTextField name="code" control={control} label="Department code (optional)" placeholder="Auto-generated if blank" />
          <RHFSelect
            name="managerId"
            control={control}
            label="Department manager"
            emptyOption="No manager"
            options={(managers ?? []).map((manager) => ({ value: manager.id, label: manager.fullName }))}
          />
          <RHFTextField name="description" control={control} label="Description" multiline minRows={3} sx={{ gridColumn: { md: 'span 2' } }} />
        </Box>
        <Stack direction="row" spacing={1.5} mt={3}>
          <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : department ? 'Save changes' : 'Create department'}
          </Button>
          <Button type="button" variant="outlined" onClick={() => navigate('/departments')}>Cancel</Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
