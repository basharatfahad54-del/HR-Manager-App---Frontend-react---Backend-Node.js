import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmployeeForm } from '../features/employees/EmployeeForm';
import type { Employee } from '../types';
import { makeEmployee } from './fixtures';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  options: vi.fn(),
  listDepartments: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('../services/resources', () => ({
  employeeService: { create: mocks.create, update: mocks.update, options: mocks.options },
  departmentService: { list: mocks.listDepartments },
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}));

function renderForm(employee?: Employee) {
  return render(
    <MemoryRouter initialEntries={['/employees/new']}>
      <Routes>
        <Route path="/employees/new" element={<EmployeeForm employee={employee} />} />
        <Route path="/employees/:id" element={<div>Employee details page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EmployeeForm', () => {
  beforeEach(() => {
    mocks.listDepartments.mockResolvedValue({
      items: [{ id: 'dept-1', name: 'Engineering', code: 'ENG' }],
      meta: undefined,
    });
    mocks.options.mockResolvedValue([]);
    mocks.create.mockResolvedValue({ id: 'emp-new' });
    mocks.update.mockResolvedValue({ id: 'emp-1' });
  });

  it('validates required fields and creates an employee', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: /create employee/i }));
    expect(await screen.findByText('First name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Last name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(mocks.create).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('First name'), 'Alice');
    await user.type(screen.getByLabelText('Last name'), 'Brown');
    await user.type(screen.getByLabelText('Email'), 'alice.brown@hrms.com');
    await user.type(screen.getByLabelText('Designation'), 'Product Designer');
    await user.click(screen.getByRole('button', { name: /create employee/i }));

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Alice',
          lastName: 'Brown',
          email: 'alice.brown@hrms.com',
          designation: 'Product Designer',
        }),
      );
    });
    expect(await screen.findByText('Employee details page')).toBeInTheDocument();
    expect(mocks.showToast).toHaveBeenCalledWith('Employee created successfully');
  });

  it('loads an existing employee and saves edits', async () => {
    const user = userEvent.setup();
    const employee = makeEmployee();
    renderForm(employee);

    expect(screen.getByLabelText('First name')).toHaveValue('Jane');
    expect(screen.getByLabelText('Email')).toHaveValue('jane.doe@hrms.com');

    const firstName = screen.getByLabelText('First name');
    await user.clear(firstName);
    await user.type(firstName, 'Janet');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith(
        'emp-1',
        expect.objectContaining({ firstName: 'Janet', lastName: 'Doe' }),
      );
    });
    expect(await screen.findByText('Employee details page')).toBeInTheDocument();
  });
});
