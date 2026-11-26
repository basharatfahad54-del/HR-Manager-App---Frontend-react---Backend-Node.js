import { Router } from 'express';
import * as activity from '../controllers/activity.controller.js';
import * as auth from '../controllers/auth.controller.js';
import * as attendance from '../controllers/attendance.controller.js';
import * as dashboard from '../controllers/dashboard.controller.js';
import * as department from '../controllers/department.controller.js';
import * as employee from '../controllers/employee.controller.js';
import * as leave from '../controllers/leave.controller.js';
import * as profile from '../controllers/profile.controller.js';
import * as report from '../controllers/report.controller.js';
import * as upload from '../controllers/upload.controller.js';
import { authenticate, authorize, requireAccount } from '../middleware/auth.js';
import { authLimiter, forgotPasswordLimiter, uploadLimiter } from '../middleware/rateLimit.js';
import { PERMISSIONS } from '../types/domain.js';

export const router = Router();

router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/guest', auth.guest);
router.post('/auth/forgot-password', forgotPasswordLimiter, auth.forgotPassword);
router.post('/auth/reset-password', auth.resetPassword);

// Read endpoints are public; a guest token supplies the demo identity for row scoping.
router.use(authenticate);

router.get('/auth/me', requireAccount, auth.me);
router.post('/auth/logout', requireAccount, auth.logout);
router.post('/auth/change-password', requireAccount, auth.changePassword);

router.get('/dashboard', authorize(PERMISSIONS.DASHBOARD_READ), dashboard.get);

router.get('/employees/options', authorize(PERMISSIONS.EMPLOYEE_READ, PERMISSIONS.USER_READ), employee.options);
router.get('/employees', authorize(PERMISSIONS.EMPLOYEE_READ), employee.list);
router.post('/employees', requireAccount, authorize(PERMISSIONS.EMPLOYEE_WRITE), employee.create);
router.get('/employees/:id', authorize(PERMISSIONS.EMPLOYEE_READ), employee.get);
router.patch('/employees/:id', requireAccount, authorize(PERMISSIONS.EMPLOYEE_WRITE), employee.update);
router.delete('/employees/:id', requireAccount, authorize(PERMISSIONS.EMPLOYEE_DELETE), employee.remove);

router.get('/departments/options', authorize(PERMISSIONS.DEPARTMENT_READ, PERMISSIONS.EMPLOYEE_READ), department.options);
router.get('/departments', authorize(PERMISSIONS.DEPARTMENT_READ), department.list);
router.post('/departments', requireAccount, authorize(PERMISSIONS.DEPARTMENT_WRITE), department.create);
router.get('/departments/:id', authorize(PERMISSIONS.DEPARTMENT_READ), department.get);
router.patch('/departments/:id', requireAccount, authorize(PERMISSIONS.DEPARTMENT_WRITE), department.update);
router.delete('/departments/:id', requireAccount, authorize(PERMISSIONS.DEPARTMENT_DELETE), department.remove);

router.get('/attendance/report', authorize(PERMISSIONS.ATTENDANCE_READ), attendance.report);
router.get('/attendance', authorize(PERMISSIONS.ATTENDANCE_READ), attendance.list);
router.post('/attendance/check-in', requireAccount, authorize(PERMISSIONS.ATTENDANCE_WRITE), attendance.checkIn);
router.post('/attendance/check-out', requireAccount, authorize(PERMISSIONS.ATTENDANCE_WRITE), attendance.checkOut);

router.get('/leaves/balances', authorize(PERMISSIONS.LEAVE_READ), leave.balances);
router.get('/leaves', authorize(PERMISSIONS.LEAVE_READ), leave.list);
router.post('/leaves', requireAccount, authorize(PERMISSIONS.LEAVE_WRITE), leave.apply);
router.patch('/leaves/:id/review', requireAccount, authorize(PERMISSIONS.LEAVE_APPROVE), leave.review);
router.patch('/leaves/:id/cancel', requireAccount, authorize(PERMISSIONS.LEAVE_WRITE), leave.cancel);

router.get('/reports/:type', authorize(PERMISSIONS.REPORT_READ), report.get);

router.get('/profile', profile.get);
router.patch('/profile', requireAccount, profile.update);
router.get('/profile/attendance', profile.attendance);
router.get('/profile/leaves', profile.leaves);
router.get('/profile/leave-balances', profile.balances);

router.get('/activity', authorize(PERMISSIONS.ACTIVITY_READ), activity.list);

router.post('/uploads/photo', requireAccount, uploadLimiter, upload.photoMiddleware, upload.photo);

export default router;
