import { FormControl, FormHelperText, InputLabel, MenuItem, Select, TextField, type TextFieldProps } from '@mui/material';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { useId, type ReactNode } from 'react';

type BaseProps<T extends FieldValues> = {
  name: Path<T>;
  control: Control<T>;
  label: string;
};

export function RHFTextField<T extends FieldValues>(
  props: BaseProps<T> & Omit<TextFieldProps, 'name' | 'label' | 'error' | 'helperText'>,
) {
  const { name, control, label, ...rest } = props;
  const { field, fieldState } = useController({ name, control });
  return (
    <TextField
      {...rest}
      {...field}
      value={field.value ?? ''}
      label={label}
      fullWidth
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message ?? ' '}
      margin="dense"
    />
  );
}

type SelectProps<T extends FieldValues> = BaseProps<T> & {
  options: Array<{ value: string; label: string }>;
  emptyOption?: string;
  disabled?: boolean;
};

export function RHFSelect<T extends FieldValues>({ name, control, label, options, emptyOption, disabled }: SelectProps<T>) {
  const { field, fieldState } = useController({ name, control });
  const selectId = useId();
  // Options are fetched asynchronously. Until they arrive, show the empty
  // option rather than letting MUI warn about an out-of-range value.
  const displayValue =
    field.value === '' || field.value == null || options.some((option) => option.value === field.value)
      ? (field.value ?? '')
      : '';
  return (
    <FormControl fullWidth error={Boolean(fieldState.error)} margin="dense" disabled={disabled}>
      <InputLabel id={`${selectId}-label`}>{label}</InputLabel>
      <Select {...field} labelId={`${selectId}-label`} id={selectId} value={displayValue} label={label}>
        {emptyOption && <MenuItem value="">{emptyOption}</MenuItem>}
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      <FormHelperText>{fieldState.error?.message ?? ' '}</FormHelperText>
    </FormControl>
  );
}

type CustomControllerProps<T extends FieldValues> = Omit<BaseProps<T>, 'label'> & {
  children: (props: {
    value: unknown;
    onChange: (value: unknown) => void;
    onBlur: () => void;
    error: string | undefined;
  }) => ReactNode;
};

export function RHFController<T extends FieldValues>({ name, control, children }: CustomControllerProps<T>) {
  const { field, fieldState } = useController({ name, control });
  return (
    <>
      {children({
        value: field.value,
        onChange: field.onChange,
        onBlur: field.onBlur,
        error: fieldState.error?.message,
      })}
    </>
  );
}
