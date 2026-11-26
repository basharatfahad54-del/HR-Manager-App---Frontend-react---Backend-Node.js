import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmployeesPage } from '../features/employees/EmployeesPage';
import { allPermissions, makeEmployee } from './fixtures';

const mocks = vi.hoisted(() => ({
  listEmployees: vi.fn(),
  removeEmployee: vi.fn(),
  listDepartments: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('../services/resources', () => ({
  employeeService: { list: mocks.listEmployees, remove: mocks.removeEmployee },
  departmentService: { list: mocks.listDepartments },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: 'token',
    user: { permissions: allPermissions },
    hasPermission: (permission: (typeof allPermissions)[number]) => allPermissions.includes(permission),
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({ showToast: mocks.showToast }),
}));

const employees = [
  makeEmployee(),
  makeEmployee({
    id: 'emp-2',
    employeeId: 'EMP-002',
    firstName: 'John',
    lastName: 'Smith',
    fullName: 'John Smith',
    email: 'john.smith@hrms.com',
    designation: 'Sales Lead',
    departmentId: 'dept-2',
    departmentName: 'Sales',
    status: 'ON_LEAVE',
  }),
];

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/employees']}>
      <Routes>
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/employees/new" element={<div>New employee form</div>} />
        <Route path="/employees/:id" element={<div>Employee details</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EmployeesPage', () => {
  beforeEach(() => {
    mocks.listDepartments.mockResolvedValue({
      items: [
        { id: 'dept-1', name: 'Engineering', code: 'ENG' },
        { id: 'dept-2', name: 'Sales', code: 'SAL' },
      ],
      meta: undefined,
    });
    mocks.listEmployees.mockImplementation(async (params: Record<string, unknown>) => {
      const q = String(params.q ?? '').toLowerCase();
      const departmentId = params.departmentId as string | undefined;
      const status = params.status as string | undefined;
      const items = employees.filter(
        (employee) =>
          (!q || employee.fullName.toLowerCase().includes(q) || employee.email.toLowerCase().includes(q)) &&
          (!departmentId || employee.departmentId === departmentId) &&
          (!status || employee.status === status),
      );
      return { items, meta: { page: 1, limit: 10, total: items.length, totalPages: 1 } };
    });
  });

  it('renders employees returned by the API', async () => {
    renderPage();

    expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('John Smith')).toBeInTheDocument();
    expect(screen.getByText(/showing 1–2 of 2/i)).toBeInTheDocument();
  });

  it('searches employees after the debounce delay', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Jane Doe');

    await user.type(screen.getByLabelText(/search employees/i), 'John');

    await waitFor(
      () => {
        expect(mocks.listEmployees).toHaveBeenCalledWith(
          expect.objectContaining({ q: 'John', page: 1 }),
          expect.anything(),
        );
      },
      { timeout: 1500 },
    );
    expect(await screen.findByText('John Smith')).toBeInTheDocument();
  });

  it('filters by department and status', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Jane Doe');

    await user.click(screen.getByLabelText('Department'));
    await user.click(await screen.findByRole('option', { name: 'Sales' }));
    await user.click(screen.getByLabelText('Status'));
    await user.click(await screen.findByRole('option', { name: /on leave/i }));

    await waitFor(() => {
      expect(mocks.listEmployees).toHaveBeenCalledWith(
        expect.objectContaining({ departmentId: 'dept-2', status: 'ON_LEAVE' }),
        expect.anything(),
      );
    });
    expect(await screen.findByText('John Smith')).toBeInTheDocument();
    expect(screen.queryByText('Jane Doe')).not.toBeInTheDocument();
  });

  it('navigates to the create form', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: /add employee/i }));

    expect(await screen.findByText('New employee form')).toBeInTheDocument();
  });

  it('deletes an employee after confirmation', async () => {
    const user = userEvent.setup();
    mocks.removeEmployee.mockResolvedValue({});
    renderPage();
    await screen.findByText('Jane Doe');

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);

    expect(await screen.findByText(/are you sure you want to delete jane doe/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^delete$/i }));

    await waitFor(() => {
      expect(mocks.removeEmployee).toHaveBeenCalledWith('emp-1');
    });
    expect(mocks.showToast).toHaveBeenCalledWith('Employee deleted');
  });
});
