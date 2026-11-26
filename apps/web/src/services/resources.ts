import { apiClient, apiDelete, apiGet, apiPatch, apiPost } from './apiClient';
import type {
  Activity,
  ApiEnvelope,
  Attendance,
  DashboardData,
  Department,
  DepartmentOption,
  Employee,
  EmployeeInput,
  EmployeeOption,
  LeaveBalance,
  LeaveRequest,
  Paginated,
  QueryParams,
  PhotoUploadResult,
  ReportData,
} from '../types';

function unwrap<T>(envelope: ApiEnvelope<T>): T {
  return envelope.data;
}

export const employeeService = {
  list: async (params: QueryParams, signal?: AbortSignal): Promise<Paginated<Employee>> => {
    const response = await apiGet<Employee[]>('/employees', params, signal);
    return { items: response.data, meta: response.meta };
  },
  options: async () => unwrap(await apiGet<EmployeeOption[]>('/employees/options')),
  get: async (id: string, signal?: AbortSignal) => unwrap(await apiGet<Employee>(`/employees/${id}`, undefined, signal)),
  create: async (input: EmployeeInput) => unwrap(await apiPost<Employee>('/employees', input)),
  update: async (id: string, input: Partial<EmployeeInput>) =>
    unwrap(await apiPatch<Employee>(`/employees/${id}`, input)),
  remove: async (id: string) => unwrap(await apiDelete<{ deleted: boolean }>(`/employees/${id}`)),
};

export const departmentService = {
  list: async (params: QueryParams, signal?: AbortSignal): Promise<Paginated<Department>> => {
    const response = await apiGet<Department[]>('/departments', params, signal);
    return { items: response.data, meta: response.meta };
  },
  options: async () => unwrap(await apiGet<DepartmentOption[]>('/departments/options')),
  get: async (id: string, signal?: AbortSignal) => unwrap(await apiGet<Department>(`/departments/${id}`, undefined, signal)),
  create: async (input: Partial<Department>) => unwrap(await apiPost<Department>('/departments', input)),
  update: async (id: string, input: Partial<Department>) =>
    unwrap(await apiPatch<Department>(`/departments/${id}`, input)),
  remove: async (id: string) => unwrap(await apiDelete<{ deleted: boolean }>(`/departments/${id}`)),
};

export const dashboardService = {
  get: async (signal?: AbortSignal) => unwrap(await apiGet<DashboardData>('/dashboard', undefined, signal)),
};

export const attendanceService = {
  list: async (params: QueryParams, signal?: AbortSignal): Promise<Paginated<Attendance>> => {
    const response = await apiGet<Attendance[]>('/attendance', params, signal);
    return { items: response.data, meta: response.meta };
  },
  report: async (params: QueryParams) => unwrap(await apiGet<ReportData>('/attendance/report', params)),
  checkIn: async (employeeId?: string) =>
    unwrap(await apiPost<Attendance>('/attendance/check-in', employeeId ? { employeeId } : {})),
  checkOut: async (employeeId?: string) =>
    unwrap(await apiPost<Attendance>('/attendance/check-out', employeeId ? { employeeId } : {})),
};

export const leaveService = {
  list: async (params: QueryParams, signal?: AbortSignal): Promise<Paginated<LeaveRequest>> => {
    const response = await apiGet<LeaveRequest[]>('/leaves', params, signal);
    return { items: response.data, meta: response.meta };
  },
  balances: async (params?: QueryParams) => unwrap(await apiGet<LeaveBalance[]>('/leaves/balances', params)),
  apply: async (input: {
    employeeId?: string;
    type: 'ANNUAL' | 'SICK' | 'CASUAL';
    startDate: string;
    endDate: string;
    reason: string;
  }) => unwrap(await apiPost<LeaveRequest>('/leaves', input)),
  review: async (id: string, status: 'APPROVED' | 'REJECTED' | 'CANCELLED', note?: string) =>
    unwrap(await apiPatch<LeaveRequest>(`/leaves/${id}/review`, { status, note })),
  cancel: async (id: string) => unwrap(await apiPatch<LeaveRequest>(`/leaves/${id}/cancel`, {})),
};

export const reportService = {
  get: async (type: string, params: QueryParams) => unwrap(await apiGet<ReportData>(`/reports/${type}`, params)),
  downloadCsv: async (type: string, params: QueryParams) => {
    const response = await apiClient.get<Blob>(`/reports/${type}`, {
      params: { ...params, format: 'csv' },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${type}-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export type Profile = Pick<
  Employee,
  | 'id'
  | 'employeeId'
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'photoUrl'
  | 'gender'
  | 'dateOfBirth'
  | 'address'
  | 'designation'
  | 'joiningDate'
  | 'employmentType'
  | 'salary'
  | 'status'
> & {
  department: { id: string; name: string; code: string } | null;
  reportingManager: string | null;
  account: { id: string; email: string; role: string; lastLoginAt: string | null };
};

export const profileService = {
  get: async () => unwrap(await apiGet<Profile>('/profile')),
  update: async (input: Record<string, unknown>) => unwrap(await apiPatch<Profile>('/profile', input)),
  attendance: async () => unwrap(await apiGet<Paginated<Attendance>>('/profile/attendance')),
  leaves: async () => unwrap(await apiGet<Paginated<LeaveRequest>>('/profile/leaves')),
  balances: async () => unwrap(await apiGet<LeaveBalance[]>('/profile/leave-balances')),
};

export const activityService = {
  list: async (params?: QueryParams): Promise<Paginated<Activity>> => {
    const response = await apiGet<Activity[]>('/activity', params);
    return { items: response.data, meta: response.meta };
  },
};

export const uploadService = {
  photo: async (file: File, employeeId?: string, signal?: AbortSignal): Promise<PhotoUploadResult> => {
    const formData = new FormData();
    formData.append('photo', file);
    if (employeeId) formData.append('employeeId', employeeId);
    const response = await apiClient.post<ApiEnvelope<PhotoUploadResult>>('/uploads/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal,
    });
    return unwrap(response.data);
  },
};
