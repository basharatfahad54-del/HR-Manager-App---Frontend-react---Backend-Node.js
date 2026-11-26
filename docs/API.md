# HR Manager API reference

Base URL during local development: `http://localhost:4000/api`.

## Response format

Successful JSON responses use a consistent envelope:

```json
{
  "success": true,
  "data": {},
  "message": "Optional success message",
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

Failures use:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {}
  }
}
```

Common status codes: `200` success, `201` created, `400` validation/upload error, `401` authentication required, `403` forbidden, `404` not found, `409` duplicate value, `429` rate limited, `500` unexpected error.

## Authentication

All endpoints require `Authorization: Bearer <token>` except the public auth endpoints and `/api/health`. The frontend automatically obtains a **read-only guest token** from `POST /api/auth/guest` so every dashboard view can load real data without a login screen. Mutations require a real account token and the listed permission; a guest token receives `403` with `Sign in to make changes`.

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"hr@hrms.com","password":"Demo@123"}'
```

The response contains `data.token` and `data.user` (with the user's role and permission list). Tokens expire according to `JWT_EXPIRES_IN` (default `1h`).

Create a demo account with `POST /api/auth/register`; it returns the same `{ token, user }` shape and signs the new account in. Disable this endpoint and the guest endpoint before production use.

## Roles and permissions

| Role | Permissions |
| --- | --- |
| `SUPER_ADMIN` | All permissions |
| `HR_MANAGER` | All permissions |
| `DEPARTMENT_MANAGER` | `dashboard:read`, `employee:read`, `department:read`, `attendance:read`, `leave:read`, `leave:write`, `leave:approve` |
| `EMPLOYEE` | `dashboard:read`, `attendance:read`, `attendance:write`, `leave:read`, `leave:write` |

Backend authorization is authoritative. Frontend permission checks only control what is rendered.

Row scoping:

- `EMPLOYEE` records are scoped to their own employee ID.
- `DEPARTMENT_MANAGER` records are scoped to their department. Explicit `employeeId` filters for other employees are rejected.
- `HR_MANAGER` and `SUPER_ADMIN` can access all records.

## Endpoints

> Every `GET` endpoint below accepts either a real account token or the public guest token. `POST`, `PATCH`, and `DELETE` endpoints require a real account token unless marked Public.

### Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Checks API and database connectivity |

### Auth

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT |
| `POST` | `/api/auth/register` | Public | Create a demo account and receive a JWT |
| `POST` | `/api/auth/guest` | Public | Issue a read-only guest token for public browsing |
| `POST` | `/api/auth/forgot-password` | Public | Create a one-hour reset token; returns `devToken` outside production |
| `POST` | `/api/auth/reset-password` | Public | Reset a password with token and strong new password |
| `GET` | `/api/auth/me` | Account | Return the current user and permissions |
| `POST` | `/api/auth/logout` | Account | Record a logout activity event |
| `POST` | `/api/auth/change-password` | Account | Change password after verifying the current one |

Password rules: minimum 8 characters, at least one uppercase letter, one lowercase letter, and one digit. New password must differ from the current one.

### Dashboard

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard` | `dashboard:read` | Stats, department distribution, six-month growth, recent activity |

### Employees

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/employees/options` | `employee:read` or `user:read` | Lightweight list for dropdowns |
| `GET` | `/api/employees` | `employee:read` | Paginated employee list |
| `POST` | `/api/employees` | `employee:write` | Create an employee |
| `GET` | `/api/employees/:id` | `employee:read` | Employee details including reportees, balances, and counts |
| `PATCH` | `/api/employees/:id` | `employee:write` | Update an employee |
| `DELETE` | `/api/employees/:id` | `employee:delete` | Delete an employee |

`GET /api/employees` query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `page` | integer ≥ 1 | `1` |
| `limit` | integer 1–100 | `10` |
| `q` | text | — |
| `departmentId` | id | — |
| `status` | `ACTIVE`, `INACTIVE`, `ON_LEAVE`, `TERMINATED` | — |
| `employmentType` | `FULL_TIME`, `PART_TIME`, `CONTRACT`, `INTERN` | — |
| `managerId` | employee id | — |
| `fromDate`, `toDate` | date strings | — |
| `sort` | `firstName`, `lastName`, `employeeId`, `joiningDate`, `designation`, `status`, `createdAt`, `salary` | `createdAt` |
| `order` | `asc`, `desc` | `desc` |

Create/update body fields: `employeeId?`, `firstName`, `lastName`, `email`, `phone?`, `photoUrl?`, `gender?`, `dateOfBirth?`, `address?`, `departmentId?`, `designation`, `joiningDate`, `employmentType`, `salary?`, `status`, `reportingManagerId?`. Dates must be ISO datetime strings.

### Departments

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/departments/options` | `department:read` or `employee:read` | Lightweight list for dropdowns |
| `GET` | `/api/departments` | `department:read` | Paginated department list |
| `POST` | `/api/departments` | `department:write` | Create a department |
| `GET` | `/api/departments/:id` | `department:read` | Department details with employees |
| `PATCH` | `/api/departments/:id` | `department:write` | Update a department or manager |
| `DELETE` | `/api/departments/:id` | `department:delete` | Delete an unassigned department |

`GET /api/departments` supports `page`, `limit`, `q`, `sort` (`name`, `code`, `createdAt`), and `order`.

Create/update body fields: `code?`, `name`, `description?`, `managerId?`.

### Attendance

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/attendance/report` | `attendance:read` | Aggregated attendance summary |
| `GET` | `/api/attendance` | `attendance:read` | Paginated attendance records |
| `POST` | `/api/attendance/check-in` | `attendance:write` | Check in, optionally with `date`, `checkIn`, and `notes` |
| `POST` | `/api/attendance/check-out` | `attendance:write` | Check out, optionally with `date` and `checkOut` |

`GET /api/attendance` supports `page`, `limit`, `employeeId`, `departmentId`, `status` (`PRESENT`, `LATE`, `HALF_DAY`, `ABSENT`), `fromDate`, `toDate`, `sort` (`date`, `checkIn`, `status`), and `order`.

`GET /api/attendance/report` supports `fromDate`, `toDate`, and `departmentId`.

### Leave

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/leaves/balances` | `leave:read` | Leave balances, optionally by employee/year |
| `GET` | `/api/leaves` | `leave:read` | Paginated leave requests |
| `POST` | `/api/leaves` | `leave:write` | Apply for leave |
| `PATCH` | `/api/leaves/:id/review` | `leave:approve` | Approve/reject/cancel with optional note |
| `PATCH` | `/api/leaves/:id/cancel` | `leave:write` | Cancel your own pending request |

Apply body: `employeeId?`, `type` (`ANNUAL`, `SICK`, `CASUAL`), `startDate`, `endDate`, `reason` (5–1000 characters). `endDate` must be on or after `startDate`.

`GET /api/leaves` supports `page`, `limit`, `employeeId`, `departmentId`, `status` (`PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`), `type`, `fromDate`, `toDate`, `sort` (`createdAt`, `startDate`, `status`, `days`), and `order`.

`GET /api/leaves/balances` supports `employeeId` and `year`.

### Reports

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/reports/:type` | `report:read` | JSON or CSV report |

Valid types: `employees`, `departments`, `attendance`, `leaves`, `joining`.

Query parameters: `fromDate`, `toDate`, `departmentId`, `format` (`json` or `csv`, default `json`).

CSV responses are raw `text/csv` with a `Content-Disposition` attachment header; they are not wrapped in the JSON envelope.

```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:4000/api/reports/attendance?fromDate=2026-01-01&toDate=2026-12-31&format=csv"
```

### Profile

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/profile` | Authenticated | Current user's employee profile |
| `PATCH` | `/api/profile` | Authenticated | Update phone, address, photo URL, gender, date of birth |
| `GET` | `/api/profile/attendance` | Authenticated | Own recent attendance |
| `GET` | `/api/profile/leaves` | Authenticated | Own recent leave requests |
| `GET` | `/api/profile/leave-balances` | Authenticated | Own leave balances |

### Activity

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `GET` | `/api/activity` | `activity:read` | Paginated audit/activity log |

### Photo upload

| Method | Path | Permission | Description |
| --- | --- | --- | --- |
| `POST` | `/api/uploads/photo` | Authenticated | Upload a profile photo |

- Multipart field: `photo` (single file).
- Optional form field: `employeeId`. Omit it to upload for the signed-in user's own profile.
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/gif`.
- Maximum size: 5 MB.
- Users may always upload for themselves. Uploading for another employee requires `employee:write`.
- Files are written to `server/uploads/` with generated UUID names and served at `/uploads/<filename>`.

```bash
curl -X POST http://localhost:4000/api/uploads/photo \
  -H "Authorization: Bearer $TOKEN" \
  -F "photo=@avatar.png" \
  -F "employeeId=EMP-001"
```

Success response:

```json
{
  "success": true,
  "data": {
    "employeeId": "employee-id",
    "photoUrl": "/uploads/2f4c8e6f-1a2b-4c3d-8e9f-0a1b2c3d4e5f.png",
    "fullName": "Jane Doe"
  },
  "message": "Photo uploaded successfully",
  "status": 201
}
```

Upload error codes: `INVALID_FILE_TYPE`, `FILE_TOO_LARGE`, `INVALID_UPLOAD`, `BAD_REQUEST`, `FORBIDDEN`, and `NOT_FOUND`.

## Static uploads

`GET /uploads/<filename>` is served by the API. Vite proxies `/uploads` to `http://localhost:4000` during development, so the frontend can use the `photoUrl` value returned by the upload endpoint directly.

## Rate limits

| Endpoint group | Limit |
| --- | --- |
| Login | 10 requests / 15 minutes |
| Forgot password | 5 requests / hour |
| Photo upload | 30 requests / 10 minutes |

Rate limits are skipped in `NODE_ENV=test`.
