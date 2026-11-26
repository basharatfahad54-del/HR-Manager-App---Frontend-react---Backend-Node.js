import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { useEffect, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { RHFController, RHFSelect, RHFTextField } from '../../components/forms/FormFields';
import { PhotoUpload } from '../../components/forms/PhotoUpload';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { apiErrorMessage } from '../../services/apiClient';
import { departmentService, employeeService } from '../../services/resources';
import type { Employee, EmployeeInput } from '../../types';

const schema = z.object({
  employeeId: z.string().optional(),
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().trim().min(2, 'Last name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().optional(),
  photoUrl: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', '']).optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  departmentId: z.string().optional(),
  designation: z.string().trim().min(2, 'Designation is required'),
  joiningDate: z.string().min(1, 'Joining date is required'),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']),
  salary: z.coerce.number().min(0, 'Salary cannot be negative').optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED']),
  reportingManagerId: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;
const emptyValues: FormValues = {
  employeeId: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  photoUrl: '',
  gender: '',
  dateOfBirth: '',
  address: '',
  departmentId: '',
  designation: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  employmentType: 'FULL_TIME',
  salary: undefined,
  status: 'ACTIVE',
  reportingManagerId: '',
};

const isoDate = (value?: string) => (value ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`).toISOString() : null);

export function EmployeeForm({ employee }: { employee?: Employee }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: departments } = useApi((signal) => departmentService.list({ limit: 100 }, signal).then((r) => r.items), []);
  const { data: managers } = useApi((signal) => employeeService.options().then((items) => {
    void signal;
    return items;
  }), []);
  const [serverError, setServerError] = useState<string | null>(null);

  const { control, handleSubmit, reset, formState: { isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: emptyValues,
  });

  useEffect(() => {
    if (!employee) return;
    reset({
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      phone: employee.phone ?? '',
      photoUrl: employee.photoUrl ?? '',
      gender: employee.gender ?? '',
      dateOfBirth: employee.dateOfBirth ? employee.dateOfBirth.slice(0, 10) : '',
      address: employee.address ?? '',
      departmentId: employee.departmentId ?? '',
      designation: employee.designation,
      joiningDate: employee.joiningDate.slice(0, 10),
      employmentType: employee.employmentType,
      salary: employee.salary ?? undefined,
      status: employee.status,
      reportingManagerId: employee.reportingManagerId ?? '',
    });
  }, [employee, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const payload: EmployeeInput = {
      ...values,
      employeeId: values.employeeId || undefined,
      phone: values.phone || null,
      photoUrl: values.photoUrl || null,
      gender: values.gender || null,
      dateOfBirth: isoDate(values.dateOfBirth),
      address: values.address || null,
      departmentId: values.departmentId || null,
      reportingManagerId: values.reportingManagerId || null,
      salary: values.salary ?? null,
      joiningDate: isoDate(values.joiningDate)!,
    };
    try {
      if (employee) {
        await employeeService.update(employee.id, payload);
        showToast('Employee updated successfully');
        navigate(`/employees/${employee.id}`);
      } else {
        const created = await employeeService.create(payload);
        showToast('Employee created successfully');
        navigate(`/employees/${created.id}`);
      }
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Could not save employee'));
    }
  });

  return (
    <Card component="form" onSubmit={onSubmit} noValidate>
      <CardContent sx={{ p: 3 }}>
        {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
        <Typography variant="h6" mb={2}>Personal information</Typography>
        <Box className="grid gap-x-4 md:grid-cols-2">
          <RHFTextField name="firstName" control={control} label="First name" />
          <RHFTextField name="lastName" control={control} label="Last name" />
          <RHFTextField name="employeeId" control={control} label="Employee ID (optional)" placeholder="Auto-generated if blank" />
          <RHFTextField name="email" control={control} label="Email" type="email" />
          <RHFTextField name="phone" control={control} label="Phone" />
          <RHFSelect
            name="gender"
            control={control}
            label="Gender"
            emptyOption="Not specified"
            options={[
              { value: 'MALE', label: 'Male' },
              { value: 'FEMALE', label: 'Female' },
              { value: 'OTHER', label: 'Other' },
            ]}
          />
          <RHFTextField name="dateOfBirth" control={control} label="Date of birth" type="date" slotProps={{ inputLabel: { shrink: true } }} />
          <RHFController<FormValues> name="photoUrl" control={control}>
            {({ value, onChange, onBlur, error }) => (
              <PhotoUpload
                value={typeof value === 'string' ? value : null}
                onChange={onChange}
                onBlur={onBlur}
                employeeId={employee?.id}
                error={error}
              />
            )}
          </RHFController>
          <RHFTextField name="address" control={control} label="Address" multiline minRows={2} sx={{ gridColumn: { md: 'span 2' } }} />
        </Box>

        <Typography variant="h6" mt={3} mb={2}>Employment information</Typography>
        <Box className="grid gap-x-4 md:grid-cols-2">
          <RHFSelect
            name="departmentId"
            control={control}
            label="Department"
            emptyOption="Unassigned"
            options={(departments ?? []).map((department) => ({ value: department.id, label: department.name }))}
          />
          <RHFTextField name="designation" control={control} label="Designation" />
          <RHFTextField name="joiningDate" control={control} label="Joining date" type="date" slotProps={{ inputLabel: { shrink: true } }} />
          <RHFSelect
            name="employmentType"
            control={control}
            label="Employment type"
            options={[
              { value: 'FULL_TIME', label: 'Full time' },
              { value: 'PART_TIME', label: 'Part time' },
              { value: 'CONTRACT', label: 'Contract' },
              { value: 'INTERN', label: 'Intern' },
            ]}
          />
          <RHFTextField name="salary" control={control} label="Salary" type="number" />
          <RHFSelect
            name="status"
            control={control}
            label="Employment status"
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
              { value: 'ON_LEAVE', label: 'On leave' },
              { value: 'TERMINATED', label: 'Terminated' },
            ]}
          />
          <RHFSelect
            name="reportingManagerId"
            control={control}
            label="Reporting manager"
            emptyOption="No manager"
            options={(managers ?? []).map((manager) => ({
              value: manager.id,
              label: `${manager.fullName} — ${manager.designation}`,
            }))}
          />
        </Box>

        <Stack direction="row" spacing={1.5} mt={3}>
          <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : employee ? 'Save changes' : 'Create employee'}
          </Button>
          <Button type="button" variant="outlined" onClick={() => navigate('/employees')} disabled={isSubmitting}>
            Cancel
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
