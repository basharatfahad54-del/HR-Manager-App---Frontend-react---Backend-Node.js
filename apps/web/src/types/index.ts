export type Role = 'SUPER_ADMIN' | 'HR_MANAGER' | 'DEPARTMENT_MANAGER' | 'EMPLOYEE';
export type Permission =
  | 'dashboard:read'
  | 'employee:read'
  | 'employee:write'
  | 'employee:delete'
  | 'department:read'
  | 'department:write'
  | 'department:delete'
  | 'attendance:read'
  | 'attendance:write'
  | 'leave:read'
  | 'leave:write'
  | 'leave:approve'
  | 'report:read'
  | 'activity:read'
  | 'user:read';

export type AuthUser = {
  id: string;
  email: string;
  role: Role;
  isActive: boolean;
  employeeId: string | null;
  departmentId: string | null;
  firstName: string | null;
  lastName: string | null;
  photoUrl: string | null;
  designation: string | null;
  permissions: Permission[];
};

export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
  meta?: { page: number; limit: number; total: number; totalPages: number };
};

export type Paginated<T> = { items: T[]; meta: ApiEnvelope<T>['meta'] };
export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export type Employee = {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  photoUrl: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  dateOfBirth: string | null;
  address: string | null;
  designation: string;
  joiningDate: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
  salary: number | null;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  departmentId: string | null;
  departmentName: string | null;
  departmentCode: string | null;
  reportingManagerId: string | null;
  reportingManagerName: string | null;
  createdAt: string;
  updatedAt: string;
  reportees?: Array<{ id: string; fullName?: string; firstName: string; lastName: string; employeeId: string }>;
  leaveBalances?: LeaveBalance[];
  attendanceRecords?: number;
  leaveRequests?: number;
};

export type EmployeeInput = {
  employeeId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  photoUrl?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  dateOfBirth?: string | null;
  address?: string | null;
  departmentId?: string | null;
  designation: string;
  joiningDate: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
  salary?: number | null;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  reportingManagerId?: string | null;
};

export type Department = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  managerId: string | null;
  managerName: string | null;
  employeeCount: number;
  createdAt: string;
  updatedAt: string;
  employees?: Array<Pick<Employee, 'id' | 'employeeId' | 'firstName' | 'lastName' | 'email' | 'designation' | 'status' | 'photoUrl'>>;
};

export type DepartmentOption = { id: string; name: string; code: string };
export type EmployeeOption = { id: string; employeeId: string; fullName: string; designation: string; departmentName: string | null };
export type PhotoUploadResult = { employeeId: string; photoUrl: string; fullName: string };

export type Attendance = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentId: string | null;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'PRESENT' | 'LATE' | 'HALF_DAY' | 'ABSENT';
  workingMinutes: number | null;
  notes: string | null;
};

export type LeaveRequest = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentId: string | null;
  type: 'ANNUAL' | 'SICK' | 'CASUAL';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewerId: string | null;
  reviewerEmail: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeaveBalance = {
  id: string;
  employeeId: string;
  employeeName?: string;
  employeeCode?: string;
  year: number;
  type: 'ANNUAL' | 'SICK' | 'CASUAL';
  total: number;
  used: number;
  remaining: number;
};

export type Activity = {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  description: string;
  createdAt: string;
  actor?: { id: string; email: string } | null;
};

export type DashboardData = {
  stats: {
    totalEmployees: number;
    activeEmployees: number;
    inactiveEmployees: number;
    employeesOnLeave: number;
    totalDepartments: number;
    newEmployees: number;
    pendingLeaves: number;
    todayAttendance: number;
  };
  departmentStats: Array<{ departmentId: string | null; departmentName: string; count: number }>;
  growth: Array<{ month: string; employees: number }>;
  recentActivities: Activity[];
};

export type DistributionItem = { name: string; count: number };
export type ReportData = {
  byDepartment?: DistributionItem[];
  byStatus?: Array<DistributionItem | { status: string; count: number }>;
  byEmploymentType?: DistributionItem[];
  byGender?: DistributionItem[];
  byType?: Array<{ type: string; days: number }>;
  byMonth?: Array<{ month: string; count?: number; days?: number }>;
  byEmployee?: Array<{ employeeId: string; name: string; days: number; late: number; minutes: number }>;
  summary?: Record<string, number>;
  period?: { from: string; to: string; days?: number };
  employees?: Array<Record<string, string>>;
  requests?: LeaveRequest[];
  records?: Attendance[];
};
