import type { AuthUser, DashboardData, Employee, Permission } from '../types';

export const allPermissions: Permission[] = [
  'dashboard:read',
  'employee:read',
  'employee:write',
  'employee:delete',
  'department:read',
  'department:write',
  'department:delete',
  'attendance:read',
  'attendance:write',
  'leave:read',
  'leave:write',
  'leave:approve',
  'report:read',
  'activity:read',
  'user:read',
];

export const authUser: AuthUser = {
  id: 'user-1',
  email: 'hr@hrms.com',
  role: 'HR_MANAGER',
  isActive: true,
  employeeId: 'emp-1',
  departmentId: 'dept-1',
  firstName: 'HR',
  lastName: 'Manager',
  photoUrl: null,
  designation: 'HR Manager',
  permissions: allPermissions,
};

export function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'emp-1',
    employeeId: 'EMP-001',
    firstName: 'Jane',
    lastName: 'Doe',
    fullName: 'Jane Doe',
    email: 'jane.doe@hrms.com',
    phone: '+1-555-0101',
    photoUrl: null,
    gender: 'FEMALE',
    dateOfBirth: '1992-05-14T00:00:00.000Z',
    address: '1 Main Street',
    designation: 'Software Engineer',
    joiningDate: '2024-01-15T00:00:00.000Z',
    employmentType: 'FULL_TIME',
    salary: 85000,
    status: 'ACTIVE',
    departmentId: 'dept-1',
    departmentName: 'Engineering',
    departmentCode: 'ENG',
    reportingManagerId: null,
    reportingManagerName: null,
    createdAt: '2024-01-15T00:00:00.000Z',
    updatedAt: '2024-01-15T00:00:00.000Z',
    ...overrides,
  };
}

export const dashboardData: DashboardData = {
  stats: {
    totalEmployees: 24,
    activeEmployees: 21,
    inactiveEmployees: 2,
    employeesOnLeave: 1,
    totalDepartments: 5,
    newEmployees: 3,
    pendingLeaves: 4,
    todayAttendance: 18,
  },
  departmentStats: [
    { departmentId: 'dept-1', departmentName: 'Engineering', count: 10 },
    { departmentId: 'dept-2', departmentName: 'Sales', count: 6 },
  ],
  growth: [
    { month: '2026-01', employees: 18 },
    { month: '2026-02', employees: 21 },
  ],
  recentActivities: [
    {
      id: 'activity-1',
      action: 'CREATE',
      entity: 'Employee',
      entityId: 'emp-1',
      description: 'Created employee Jane Doe',
      createdAt: new Date(Date.now() - 60_000).toISOString(),
      actor: { id: 'user-1', email: 'hr@hrms.com' },
    },
  ],
};
