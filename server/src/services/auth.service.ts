import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { ROLE_PERMISSIONS, type AuthUser, type Role } from '../types/domain.js';
import { Errors } from '../utils/http.js';
import { generateResetToken, hashResetToken, signAccessToken } from '../utils/tokens.js';
import { logActivity } from './access.js';

type UserWithEmployee = NonNullable<Awaited<ReturnType<typeof findUserByEmail>>>;
type RegisterInput = {
  email: string;
  password: string;
  fullName: string;
  role: 'EMPLOYEE' | 'DEPARTMENT_MANAGER' | 'HR_MANAGER';
};

export function toUserDto(user: UserWithEmployee) {
  return {
    id: user.id,
    email: user.email,
    role: user.role as Role,
    isActive: user.isActive,
    employeeId: user.employeeId,
    departmentId: user.employee?.departmentId ?? null,
    firstName: user.employee?.firstName ?? null,
    lastName: user.employee?.lastName ?? null,
    photoUrl: user.employee?.photoUrl ?? null,
    designation: user.employee?.designation ?? null,
    permissions: ROLE_PERMISSIONS[user.role as Role],
  };
}

async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email: email.toLowerCase().trim() }, include: { employee: true } });
}

export async function login(email: string, password: string, ip?: string) {
  const user = await findUserByEmail(email);
  if (!user || !user.isActive) throw Errors.unauthorized('Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw Errors.unauthorized('Invalid email or password');

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logActivity(user.id, 'LOGIN', 'Auth', user.id, `${user.email} signed in${ip ? ` from ${ip}` : ''}`);

  const dto = toUserDto(user);
  return {
    token: signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role as Role,
      employeeId: user.employeeId,
      departmentId: user.employee?.departmentId ?? null,
    }),
    user: dto,
  };
}

/** Issues a read-only demo session so the public site can show real data without a login wall. */
export async function guestSession() {
  const user =
    (await prisma.user.findFirst({ where: { email: 'hr@hrms.com' }, include: { employee: true } })) ??
    (await prisma.user.findFirst({
      where: { isActive: true, role: { in: ['HR_MANAGER', 'SUPER_ADMIN'] } },
      include: { employee: true },
      orderBy: { createdAt: 'asc' },
    }));

  if (!user || !user.isActive) throw Errors.notFound('Demo account is not available');

  return {
    token: signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role as Role,
      employeeId: user.employeeId,
      departmentId: user.employee?.departmentId ?? null,
      guest: true,
    }),
    user: toUserDto(user),
  };
}

/** Demo self-registration. In a production deployment this route should be disabled. */
export async function register(input: RegisterInput) {
  const email = input.email.toLowerCase().trim();
  const [existingUser, existingEmployee] = await Promise.all([
    prisma.user.findUnique({ where: { email } }),
    prisma.employee.findUnique({ where: { email } }),
  ]);
  if (existingUser || existingEmployee) throw Errors.conflict('An account with this email already exists');

  const parts = input.fullName.trim().split(/\s+/);
  const firstName = parts.shift() ?? 'New';
  const lastName = parts.join(' ') || firstName;

  let number = (await prisma.employee.count()) + 1;
  let employeeId = `EMP-${String(number).padStart(3, '0')}`;
  while (await prisma.employee.findUnique({ where: { employeeId } })) {
    number += 1;
    employeeId = `EMP-${String(number).padStart(3, '0')}`;
  }

  const role = input.role as Role;
  const designation =
    role === 'HR_MANAGER' ? 'HR Manager' : role === 'DEPARTMENT_MANAGER' ? 'Department Manager' : 'Employee';

  const employee = await prisma.employee.create({
    data: {
      employeeId,
      firstName,
      lastName,
      email,
      designation,
      joiningDate: new Date(),
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
    },
  });

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(input.password, 10),
      role,
      isActive: true,
      employeeId: employee.id,
    },
    include: { employee: true },
  });

  await logActivity(null, 'REGISTER', 'Auth', user.id, `${email} created a demo account`);

  return {
    token: signAccessToken({
      sub: user.id,
      email: user.email,
      role,
      employeeId: employee.id,
      departmentId: employee.departmentId ?? null,
    }),
    user: toUserDto(user),
  };
}

export async function me(user: AuthUser) {
  const record = await prisma.user.findUnique({ where: { id: user.id }, include: { employee: true } });
  if (!record) throw Errors.unauthorized('Account no longer exists');
  return toUserDto(record);
}

export async function logout(user: AuthUser) {
  await logActivity(user.id, 'LOGOUT', 'Auth', user.id, `${user.email} signed out`);
}

export async function forgotPassword(email: string) {
  const user = await findUserByEmail(email);
  if (!user) {
    // Always respond identically to avoid account enumeration.
    return { message: 'If the account exists, a password reset link has been generated.' };
  }

  const { token, tokenHash } = generateResetToken();
  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });
  await logActivity(user.id, 'PASSWORD_RESET_REQUEST', 'Auth', user.id, 'Password reset requested');

  const response: { message: string; devToken?: string } = {
    message: 'If the account exists, a password reset link has been generated.',
  };
  // Email delivery is external; expose the token only for local development/demo.
  if (env.NODE_ENV !== 'production') response.devToken = token;
  return response;
}

export async function resetPassword(token: string, password: string) {
  const record = await prisma.passwordReset.findUnique({ where: { tokenHash: hashResetToken(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw Errors.badRequest('This password reset link is invalid or has expired');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordReset.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  await logActivity(record.userId, 'PASSWORD_RESET', 'Auth', record.userId, 'Password was reset');
}

export async function changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
  const record = await prisma.user.findUnique({ where: { id: user.id } });
  if (!record) throw Errors.unauthorized();
  const valid = await bcrypt.compare(currentPassword, record.passwordHash);
  if (!valid) throw Errors.badRequest('Current password is incorrect');

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(newPassword, 10) },
  });
  await logActivity(user.id, 'PASSWORD_CHANGE', 'Auth', user.id, 'Password was changed');
}
