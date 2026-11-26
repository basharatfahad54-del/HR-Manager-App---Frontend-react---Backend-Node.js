# HR Manager App

A full-stack Human Resource Management System (HRMS) built with React, TypeScript, Vite, Material UI, Express, PostgreSQL, and Prisma. The app ships with realistic seeded data, role-based access control, real API-backed screens, automated tests, and local-demo documentation.

## Features

- **Authentication:** login, logout, demo signup, forgot/reset password, change password, JWT sessions, password hashing with bcrypt.
- **Public demo:** every dashboard view is open without a login wall. A read-only guest session loads real seeded data; sign in from the top-right to unlock mutations.
- **Role-based access:** `SUPER_ADMIN`, `HR_MANAGER`, `DEPARTMENT_MANAGER`, and `EMPLOYEE`, enforced on backend mutations and role-scoped reads.
- **Dashboard:** live employee/department/leave/attendance statistics, department distribution, six-month growth, and recent activity.
- **Employees:** CRUD, search, department/status/type/manager filters, date range, sorting, pagination, details, and real photo upload.
- **Departments:** CRUD, manager assignment, employee lists, and employee counts.
- **Attendance:** date/employee/department/status filters, check-in/check-out, and attendance summary reports.
- **Leave:** apply, cancel, approve/reject with reviewer notes, leave balances, and leave reports.
- **Profile:** self-service personal details, own attendance/leave history, balances, photo upload, and password change.
- **Reports:** employee, department, attendance, leave, and joining reports with date/department filters and CSV export.
- **UX:** responsive sidebar/topbar, breadcrumbs, notifications, profile menu, toasts, confirm dialogs, loading/empty/error states, light/dark theme, lazy-loaded pages, spring shared-layout nav indicators, hover/press feedback, scroll/route progress bar, and reduced-motion-aware route transitions.
- **Engineering:** layered backend (routes/controllers/services/Prisma), Context API, reusable hooks/components, Zod validation, API cancellation, rate limiting, Vitest/RTL/Supertest coverage, and ESLint.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router 7, MUI 7, Tailwind CSS, Framer Motion, React Hook Form, Zod, Axios, Recharts |
| Backend | Node.js, Express 5, TypeScript, JWT, bcryptjs, Multer, Zod, Express Rate Limit |
| Database | PostgreSQL 16, Prisma 6 |
| Tests | Vitest, React Testing Library, jsdom, Supertest |
| Tooling | ESLint, Prettier, concurrently, Docker Compose |

## Architecture

```text
.
├── apps/web/                 # Vite + React frontend
│   └── src/
│       ├── app/              # Router and providers
│       ├── components/       # Layout, forms, tables, charts, common UI
│       ├── context/          # Auth, toast, theme contexts
│       ├── features/         # Page-level feature modules
│       ├── hooks/            # useApi, useDebounce
│       ├── services/         # Axios client and typed API services
│       └── tests/            # Vitest + RTL tests
├── server/                   # Express API
│   ├── prisma/               # Schema, migration, seed
│   ├── src/
│   │   ├── config/           # Env, Prisma, upload configuration
│   │   ├── controllers/      # HTTP request handlers
│   │   ├── middleware/       # Auth and rate limiting
│   │   ├── routes/           # API route definitions
│   │   ├── services/         # Business logic
│   │   ├── utils/            # HTTP helpers, dates, CSV, tokens
│   │   └── validators/       # Zod request schemas
│   └── tests/                # Supertest API tests
├── docs/API.md               # Full endpoint reference
├── docker-compose.yml        # Local PostgreSQL service
└── package.json              # Workspace scripts
```

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Docker and Docker Compose (for PostgreSQL)
- Git (only if you want to version/push the project)

## Quick start

```powershell
# 1. Install dependencies
npm install

# 2. Create your local environment file
Copy-Item .env.example .env

# 3. Start PostgreSQL
npm run docker:db

# 4. Apply the schema and seed realistic demo data
npm run db:migrate
npm run db:seed

# 5. Start the API and web app together
npm run dev
```

- Web app: <http://localhost:5173>
- API health: <http://localhost:4000/api/health>
- Uploaded photos: `http://localhost:4000/uploads/<filename>` (proxied by Vite at `/uploads`)

If you prefer separate terminals:

```powershell
npm run dev:api
npm run dev:web
```

## Environment variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used in example | Prisma database connection |
| `JWT_SECRET` | Must be set | JWT signing secret; at least 16 characters |
| `JWT_EXPIRES_IN` | `1h` | Access-token lifetime |
| `PORT` | `4000` | API port |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins |

> The local `.env` file is gitignored. Never commit real secrets.

## Public access and demo credentials

Open `/` to land directly on the dashboard in **guest demo mode** — no login screen is shown first. The top-right corner shows **Sign In** and **Sign Up** until you authenticate. Guest sessions are read-only; write operations require a real account.

You can also create a demo account at `/signup` (Email, Password, Full Name, Role) or use one of the seeded accounts below. All seeded accounts use the same password: **`Demo@123`**.

| Email | Role | Purpose |
| --- | --- | --- |
| `admin@hrms.com` | `SUPER_ADMIN` | Full administrative access |
| `hr@hrms.com` | `HR_MANAGER` | Employee, department, leave, and report management |
| `manager@hrms.com` | `DEPARTMENT_MANAGER` | Department-scoped dashboard, attendance, and leave approvals |
| `finance@hrms.com` | `EMPLOYEE` | Employee self-service view |
| `employee@hrms.com` | `EMPLOYEE` | Employee self-service view |

Seeded data includes **24 employees**, **5 departments**, **751 attendance records**, **10 leave requests**, and **5 users**.

### Forgot-password demo

There is no email provider configured. In non-production environments, `POST /api/auth/forgot-password` returns a `devToken` in the response. Open `/reset-password?token=<devToken>` to complete the reset flow. In production this field is omitted.

## Demo walkthrough

1. Open `/` and confirm the dashboard, sidebar navigation, and top progress bar work immediately in guest mode.
2. Click **Sign In** and use a quick demo chip (for example `hr@hrms.com`) or enter `hr@hrms.com` / `Demo@123`.
3. Notice the active navigation pill sliding between top/sidebar links and the header switching to the active user with a logout action.
4. Open **Employees**: search by name/email/ID, filter by department and status, sort, and paginate.
5. Create or edit an employee and upload a JPEG/PNG/WebP/GIF photo directly in the form.
6. Open **Departments** and assign or change a department manager.
7. Open **Attendance**, filter by date, and use check-in/check-out.
8. Open **Leaves** and approve or reject a pending request with an optional note.
9. Open **Reports**, choose a report type and date range, then export CSV.
10. Open **Profile** to update contact details, upload your own photo, or change your password.
11. Sign out: you return to the public dashboard with **Sign In** / **Sign Up** visible again.
12. Optionally create an account at `/signup`, then sign in as `employee@hrms.com` to verify role-scoped access. The employee role only sees its own employee record and cannot access other employees' data.

## Screenshots

Screenshots are not committed with the source. After running the app, capture these routes and save them under `docs/screenshots/`:

| Screen | Route | Suggested filename |
| --- | --- | --- |
| Login | `/login` | `login.png` |
| Sign up | `/signup` | `signup.png` |
| Dashboard | `/dashboard` | `dashboard.png` |
| Employee list | `/employees` | `employees.png` |
| Employee form with photo upload | `/employees/new` | `employee-form.png` |
| Departments | `/departments` | `departments.png` |
| Attendance | `/attendance` | `attendance.png` |
| Leave approvals | `/leaves` | `leaves.png` |
| Reports with CSV export | `/reports` | `reports.png` |
| Profile and password | `/profile` | `profile.png` |

Then embed them in this section with markdown, for example:

```markdown
![Dashboard](docs/screenshots/dashboard.png)
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start API and web app together |
| `npm run dev:api` | Start only the Express API |
| `npm run dev:web` | Start only the Vite dev server |
| `npm run build` | Generate Prisma clients, compile backend, build frontend |
| `npm start` | Run the compiled backend (serves `apps/web/dist` when present) |
| `npm test` | Run backend and frontend test suites |
| `npm run test:api` | Run backend API tests only |
| `npm run test:web` | Run frontend component tests only |
| `npm run lint` | Lint backend and frontend |
| `npm run format` | Format source files with Prettier |
| `npm run docker:db` | Start PostgreSQL in Docker |
| `npm run db:migrate` | Create/apply the development migration |
| `npm run db:seed` | Re-seed demo data |
| `npm run db:reset` | Reset database, migrate, and seed |
| `npm run db:studio` | Open Prisma Studio |

## Testing

```powershell
npm test
```

- **Backend:** Supertest runs against a generated SQLite Prisma client derived from `server/prisma/schema.prisma`, so tests do not require PostgreSQL. API tests cover auth, RBAC, employees, departments, attendance, leave, dashboard/reports, and photo uploads.
- **Frontend:** Vitest + React Testing Library cover login/signup validation, guest topbar actions, dashboard rendering, employee list search/filter/delete, employee form validation/submission, and photo upload behavior.

Current verified results: **79 backend tests in 8 files** and **24 frontend tests in 8 files** (103 tests total). `npm run lint` exits successfully with 3 non-blocking Fast Refresh warnings, and `npm run build` succeeds with Vite chunk-size/Zod annotation warnings.

## API documentation

See [`docs/API.md`](docs/API.md) for the full endpoint reference, request/response envelope, permissions, query parameters, and curl examples.

## Known limitations and future improvements

- Photo uploads are stored on local disk under `server/uploads/` and served by the API. For production, replace this with object storage (S3/Azure Blob), add image transformation, and clean up orphaned files.
- Password reset uses a development token because no email provider is configured. Add an SMTP/email service before production use.
- JWTs are stateless; logout records an activity event but does not revoke an already-issued token until it expires. Add a token denylist or shorter lifetimes if immediate revocation is required.
- Department managers can read department-scoped lists; explicit `employeeId` filters for other employees are rejected by row-scoping logic.
- The API currently uses local disk static files and a single-process rate limiter. Use shared storage/RateLimit store when scaling horizontally.
- Public guest access and `/signup` are intentional demo features. Before production use, disable `/api/auth/guest` and `/api/auth/register` (or gate them behind an invite/approval flow) and restore route guards for the dashboard.
- Guest tokens are read-only at the middleware level, but anyone can obtain one while the guest endpoint is public. Do not expose privileged data that should remain private.
- There are no actual screenshot binaries in the repository; use the table above after running the demo.

## Troubleshooting

### Prisma generation fails with `EPERM ... query_engine-windows.dll.node`

A running `tsx watch src/server.ts` process may lock generated Prisma engine files on Windows. Stop the API/dev processes before running `npm run build`, then rerun the build.

### Database connection errors

```powershell
docker compose ps
npm run docker:db
npm run db:migrate
npm run db:seed
```

Confirm `DATABASE_URL` in `.env` matches the Docker Compose credentials.

### Port conflicts

The API defaults to `4000` and Vite to `5173`. If another process or Docker container already publishes `5173`, `docker ps` will show it and requests may reach that service instead of this app. Run this project's dev server on another port (for example `npx vite --port 5199` from `apps/web`) or stop the conflicting service. Change `PORT` in `.env` and the `server.port`/proxy target in `apps/web/vite.config.ts` if defaults need to be changed permanently.

## Git and GitHub

This workspace is intentionally not initialized as a Git repository. If you want to publish it:

```powershell
git init
git add .
git commit -m "feat: complete HRMS with auth, RBAC, reports, and photo uploads"
git remote add origin <your-repository-url>
git push -u origin main
```

The local `.env`, `node_modules/`, build output, generated Prisma clients, test databases, and uploaded images are excluded by `.gitignore`.
