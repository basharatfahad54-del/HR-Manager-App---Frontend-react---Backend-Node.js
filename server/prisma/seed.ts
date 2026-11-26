import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/prisma.js';

const DAY = 24 * 60 * 60 * 1000;

function dateDaysAgo(days: number): Date {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return new Date(today.getTime() - days * DAY);
}

function dateDaysFromNow(days: number): Date {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return new Date(today.getTime() + days * DAY);
}

const departments = [
  {
    code: 'DEP-ENG',
    name: 'Engineering',
    description: 'Product development, platform engineering and quality assurance.',
  },
  { code: 'DEP-HR', name: 'Human Resources', description: 'People operations, hiring and employee experience.' },
  { code: 'DEP-FIN', name: 'Finance', description: 'Accounting, budgeting and financial planning.' },
  { code: 'DEP-MKT', name: 'Marketing', description: 'Brand, growth and customer communications.' },
  { code: 'DEP-OPS', name: 'Operations', description: 'Business operations and administrative support.' },
];

type EmployeeSeed = {
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  dobDaysAgo: number;
  address: string;
  designation: string;
  joinDaysAgo: number;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
  salary: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  departmentCode: string;
  managerCode?: string;
};

const employees: EmployeeSeed[] = [
  { code: 'EMP-001', firstName: 'Richard', lastName: 'Halvorsen', email: 'admin@hrms.com', phone: '+1-415-555-0101', gender: 'MALE', dobDaysAgo: 14610, address: '1 Executive Drive, San Francisco, CA', designation: 'Chief Executive Officer', joinDaysAgo: 1820, employmentType: 'FULL_TIME', salary: 185000, status: 'ACTIVE', departmentCode: 'DEP-OPS' },
  { code: 'EMP-002', firstName: 'Sarah', lastName: 'Mitchell', email: 'hr@hrms.com', phone: '+1-415-555-0102', gender: 'FEMALE', dobDaysAgo: 11825, address: '24 Park Avenue, San Francisco, CA', designation: 'HR Manager', joinDaysAgo: 1320, employmentType: 'FULL_TIME', salary: 98000, status: 'ACTIVE', departmentCode: 'DEP-HR', managerCode: 'EMP-001' },
  { code: 'EMP-003', firstName: 'Daniel', lastName: 'Kim', email: 'manager@hrms.com', phone: '+1-415-555-0103', gender: 'MALE', dobDaysAgo: 10950, address: '88 Lake Street, Oakland, CA', designation: 'Engineering Manager', joinDaysAgo: 1150, employmentType: 'FULL_TIME', salary: 132000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-001' },
  { code: 'EMP-004', firstName: 'Priya', lastName: 'Sharma', email: 'priya.sharma@hrms.com', phone: '+1-415-555-0104', gender: 'FEMALE', dobDaysAgo: 10140, address: '410 Mission Street, San Francisco, CA', designation: 'Senior Software Engineer', joinDaysAgo: 980, employmentType: 'FULL_TIME', salary: 121000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-005', firstName: 'Michael', lastName: 'Chen', email: 'michael.chen@hrms.com', phone: '+1-415-555-0105', gender: 'MALE', dobDaysAgo: 10585, address: '72 Fremont Street, San Jose, CA', designation: 'DevOps Engineer', joinDaysAgo: 870, employmentType: 'FULL_TIME', salary: 112000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-006', firstName: 'Emily', lastName: 'Rodriguez', email: 'emily.rodriguez@hrms.com', phone: '+1-415-555-0106', gender: 'FEMALE', dobDaysAgo: 11315, address: '19 Valencia Street, San Francisco, CA', designation: 'Product Designer', joinDaysAgo: 760, employmentType: 'FULL_TIME', salary: 96000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-007', firstName: 'James', lastName: 'Wilson', email: 'james.wilson@hrms.com', phone: '+1-415-555-0107', gender: 'MALE', dobDaysAgo: 9540, address: '305 Elm Street, Berkeley, CA', designation: 'QA Engineer', joinDaysAgo: 690, employmentType: 'FULL_TIME', salary: 88000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-008', firstName: 'Olivia', lastName: 'Brown', email: 'olivia.brown@hrms.com', phone: '+1-415-555-0108', gender: 'FEMALE', dobDaysAgo: 11390, address: '55 Hayes Street, San Francisco, CA', designation: 'HR Specialist', joinDaysAgo: 640, employmentType: 'FULL_TIME', salary: 74000, status: 'ACTIVE', departmentCode: 'DEP-HR', managerCode: 'EMP-002' },
  { code: 'EMP-009', firstName: 'Robert', lastName: 'Taylor', email: 'robert.taylor@hrms.com', phone: '+1-415-555-0109', gender: 'MALE', dobDaysAgo: 9855, address: '120 Church Street, San Francisco, CA', designation: 'Recruiter', joinDaysAgo: 520, employmentType: 'FULL_TIME', salary: 71000, status: 'ACTIVE', departmentCode: 'DEP-HR', managerCode: 'EMP-002' },
  { code: 'EMP-010', firstName: 'Aisha', lastName: 'Patel', email: 'employee@hrms.com', phone: '+1-415-555-0110', gender: 'FEMALE', dobDaysAgo: 10640, address: '900 Market Street, San Francisco, CA', designation: 'Software Engineer', joinDaysAgo: 420, employmentType: 'FULL_TIME', salary: 92000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-011', firstName: 'Liam', lastName: 'Anderson', email: 'liam.anderson@hrms.com', phone: '+1-415-555-0111', gender: 'MALE', dobDaysAgo: 11680, address: '44 Pine Street, San Francisco, CA', designation: 'Financial Analyst', joinDaysAgo: 610, employmentType: 'FULL_TIME', salary: 83000, status: 'ACTIVE', departmentCode: 'DEP-FIN', managerCode: 'EMP-001' },
  { code: 'EMP-012', firstName: 'Sophia', lastName: 'Nguyen', email: 'sophia.nguyen@hrms.com', phone: '+1-415-555-0112', gender: 'FEMALE', dobDaysAgo: 10800, address: '78 Howard Street, San Francisco, CA', designation: 'Accountant', joinDaysAgo: 480, employmentType: 'FULL_TIME', salary: 78000, status: 'ACTIVE', departmentCode: 'DEP-FIN', managerCode: 'EMP-001' },
  { code: 'EMP-013', firstName: 'Ethan', lastName: 'Martinez', email: 'ethan.martinez@hrms.com', phone: '+1-415-555-0113', gender: 'MALE', dobDaysAgo: 12400, address: '210 Geary Street, San Francisco, CA', designation: 'Marketing Manager', joinDaysAgo: 720, employmentType: 'FULL_TIME', salary: 105000, status: 'ACTIVE', departmentCode: 'DEP-MKT', managerCode: 'EMP-001' },
  { code: 'EMP-014', firstName: 'Isabella', lastName: 'Garcia', email: 'isabella.garcia@hrms.com', phone: '+1-415-555-0114', gender: 'FEMALE', dobDaysAgo: 11020, address: '16 Fillmore Street, San Francisco, CA', designation: 'Content Strategist', joinDaysAgo: 390, employmentType: 'FULL_TIME', salary: 76000, status: 'ACTIVE', departmentCode: 'DEP-MKT', managerCode: 'EMP-013' },
  { code: 'EMP-015', firstName: 'Noah', lastName: 'Johnson', email: 'finance@hrms.com', phone: '+1-415-555-0115', gender: 'MALE', dobDaysAgo: 10200, address: '310 California Street, San Francisco, CA', designation: 'Finance Manager', joinDaysAgo: 910, employmentType: 'FULL_TIME', salary: 118000, status: 'ACTIVE', departmentCode: 'DEP-FIN', managerCode: 'EMP-001' },
  { code: 'EMP-016', firstName: 'Mia', lastName: 'Thompson', email: 'mia.thompson@hrms.com', phone: '+1-415-555-0116', gender: 'FEMALE', dobDaysAgo: 11200, address: '27 Octavia Street, San Francisco, CA', designation: 'Operations Coordinator', joinDaysAgo: 360, employmentType: 'PART_TIME', salary: 54000, status: 'ACTIVE', departmentCode: 'DEP-OPS', managerCode: 'EMP-001' },
  { code: 'EMP-017', firstName: 'Lucas', lastName: 'Walker', email: 'lucas.walker@hrms.com', phone: '+1-415-555-0117', gender: 'MALE', dobDaysAgo: 9700, address: '600 Valencia Street, San Francisco, CA', designation: 'Support Engineer', joinDaysAgo: 300, employmentType: 'FULL_TIME', salary: 79000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-018', firstName: 'Amelia', lastName: 'Lee', email: 'amelia.lee@hrms.com', phone: '+1-415-555-0118', gender: 'FEMALE', dobDaysAgo: 11500, address: '92 Castro Street, San Francisco, CA', designation: 'Graphic Designer', joinDaysAgo: 250, employmentType: 'CONTRACT', salary: 68000, status: 'ACTIVE', departmentCode: 'DEP-MKT', managerCode: 'EMP-013' },
  { code: 'EMP-019', firstName: 'Henry', lastName: 'Clark', email: 'henry.clark@hrms.com', phone: '+1-415-555-0119', gender: 'MALE', dobDaysAgo: 10400, address: '145 Irving Street, San Francisco, CA', designation: 'Data Analyst', joinDaysAgo: 200, employmentType: 'FULL_TIME', salary: 86000, status: 'ACTIVE', departmentCode: 'DEP-FIN', managerCode: 'EMP-015' },
  { code: 'EMP-020', firstName: 'Grace', lastName: 'Lewis', email: 'grace.lewis@hrms.com', phone: '+1-415-555-0120', gender: 'FEMALE', dobDaysAgo: 12100, address: '33 Ashbury Street, San Francisco, CA', designation: 'Office Administrator', joinDaysAgo: 175, employmentType: 'PART_TIME', salary: 52000, status: 'INACTIVE', departmentCode: 'DEP-OPS', managerCode: 'EMP-001' },
  { code: 'EMP-021', firstName: 'Jack', lastName: 'Robinson', email: 'jack.robinson@hrms.com', phone: '+1-415-555-0121', gender: 'MALE', dobDaysAgo: 10850, address: '411 Fillmore Street, San Francisco, CA', designation: 'Junior Developer', joinDaysAgo: 120, employmentType: 'FULL_TIME', salary: 70000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
  { code: 'EMP-022', firstName: 'Chloe', lastName: 'Young', email: 'chloe.young@hrms.com', phone: '+1-415-555-0122', gender: 'FEMALE', dobDaysAgo: 11900, address: '204 Pine Street, San Francisco, CA', designation: 'Marketing Specialist', joinDaysAgo: 85, employmentType: 'FULL_TIME', salary: 71000, status: 'ON_LEAVE', departmentCode: 'DEP-MKT', managerCode: 'EMP-013' },
  { code: 'EMP-023', firstName: 'Mason', lastName: 'Scott', email: 'mason.scott@hrms.com', phone: '+1-415-555-0123', gender: 'MALE', dobDaysAgo: 11250, address: '560 Market Street, San Francisco, CA', designation: 'IT Support', joinDaysAgo: 55, employmentType: 'CONTRACT', salary: 62000, status: 'ACTIVE', departmentCode: 'DEP-OPS', managerCode: 'EMP-001' },
  { code: 'EMP-024', firstName: 'Zoe', lastName: 'Adams', email: 'zoe.adams@hrms.com', phone: '+1-415-555-0124', gender: 'FEMALE', dobDaysAgo: 12300, address: '77 Turk Street, San Francisco, CA', designation: 'Engineering Intern', joinDaysAgo: 25, employmentType: 'INTERN', salary: 36000, status: 'ACTIVE', departmentCode: 'DEP-ENG', managerCode: 'EMP-003' },
];

const accountSeeds = [
  { email: 'admin@hrms.com', code: 'EMP-001', role: 'SUPER_ADMIN' as const },
  { email: 'hr@hrms.com', code: 'EMP-002', role: 'HR_MANAGER' as const },
  { email: 'manager@hrms.com', code: 'EMP-003', role: 'DEPARTMENT_MANAGER' as const },
  { email: 'finance@hrms.com', code: 'EMP-015', role: 'DEPARTMENT_MANAGER' as const },
  { email: 'employee@hrms.com', code: 'EMP-010', role: 'EMPLOYEE' as const },
];

const leaveSeeds = [
  { code: 'EMP-010', type: 'CASUAL', from: 3, to: 4, days: 2, reason: 'Family event', status: 'PENDING' },
  { code: 'EMP-022', type: 'ANNUAL', from: 1, to: 5, days: 5, reason: 'Vacation', status: 'PENDING' },
  { code: 'EMP-004', type: 'SICK', from: -12, to: -11, days: 2, reason: 'Flu recovery', status: 'APPROVED' },
  { code: 'EMP-006', type: 'ANNUAL', from: -40, to: -35, days: 5, reason: 'Annual leave', status: 'APPROVED' },
  { code: 'EMP-008', type: 'CASUAL', from: -25, to: -24, days: 2, reason: 'Personal work', status: 'APPROVED' },
  { code: 'EMP-012', type: 'SICK', from: -60, to: -59, days: 2, reason: 'Medical appointment', status: 'APPROVED' },
  { code: 'EMP-017', type: 'ANNUAL', from: -80, to: -76, days: 5, reason: 'Vacation', status: 'REJECTED' },
  { code: 'EMP-019', type: 'CASUAL', from: -15, to: -14, days: 2, reason: 'Home renovation', status: 'APPROVED' },
  { code: 'EMP-005', type: 'SICK', from: -5, to: -4, days: 2, reason: 'Doctor visit', status: 'APPROVED' },
  { code: 'EMP-021', type: 'CASUAL', from: -30, to: -29, days: 2, reason: 'Relocation', status: 'CANCELLED' },
] as const;

async function main() {
  console.log('Seeding database...');

  await prisma.passwordReset.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.leaveBalance.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.department.deleteMany();

  const departmentRecords = [];
  for (const department of departments) {
    departmentRecords.push(await prisma.department.create({ data: department }));
  }

  const employeeRecords = new Map<string, { id: string; code: string }>();
  for (const employee of employees) {
    const department = departmentRecords.find((item) => item.code === employee.departmentCode);
    const manager = employee.managerCode ? employeeRecords.get(employee.managerCode) : undefined;
    const created = await prisma.employee.create({
      data: {
        employeeId: employee.code,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        gender: employee.gender,
        dateOfBirth: dateDaysAgo(employee.dobDaysAgo),
        address: employee.address,
        designation: employee.designation,
        joiningDate: dateDaysAgo(employee.joinDaysAgo),
        employmentType: employee.employmentType,
        salary: employee.salary,
        status: employee.status,
        departmentId: department?.id,
        reportingManagerId: manager?.id,
      },
    });
    employeeRecords.set(employee.code, { id: created.id, code: employee.code });
  }

  const managerAssignments: Record<string, string> = {
    'DEP-ENG': 'EMP-003',
    'DEP-HR': 'EMP-002',
    'DEP-FIN': 'EMP-015',
    'DEP-MKT': 'EMP-013',
  };
  for (const [departmentCode, employeeCode] of Object.entries(managerAssignments)) {
    await prisma.department.update({
      where: { code: departmentCode },
      data: { managerId: employeeRecords.get(employeeCode)?.id },
    });
  }

  const passwordHash = await bcrypt.hash('Demo@123', 10);
  const users = new Map<string, { id: string; email: string }>();
  for (const account of accountSeeds) {
    const created = await prisma.user.create({
      data: {
        email: account.email,
        passwordHash,
        role: account.role,
        employeeId: employeeRecords.get(account.code)?.id,
        isActive: true,
      },
    });
    users.set(account.email, { id: created.id, email: created.email });
  }

  let attendanceCount = 0;
  for (let index = 0; index < employees.length; index += 1) {
    const employee = employees[index]!;
    for (let day = 1; day <= 45; day += 1) {
      const date = dateDaysAgo(day);
      if (date.getUTCDay() === 0 || date.getUTCDay() === 6) continue;
      if ((day + index) % 19 === 0) continue;

      const late = (day + index) % 7 === 0;
      const halfDay = (day + index) % 23 === 0;
      const checkIn = new Date(date.getTime() + (9 * 60 + (late ? 22 : (index % 8))) * 60 * 1000);
      const checkOut = new Date(
        date.getTime() + (halfDay ? 13 * 60 : 18 * 60 + (index % 10)) * 60 * 1000,
      );
      const workingMinutes = Math.round((checkOut.getTime() - checkIn.getTime()) / 60000);
      await prisma.attendance.create({
        data: {
          employeeId: employeeRecords.get(employee.code)!.id,
          date,
          checkIn,
          checkOut,
          status: halfDay ? 'HALF_DAY' : late ? 'LATE' : 'PRESENT',
          workingMinutes,
        },
      });
      attendanceCount += 1;
    }
  }

  const usedByEmployeeType = new Map<string, number>();
  for (const leave of leaveSeeds) {
    const employeeId = employeeRecords.get(leave.code)!.id;
    await prisma.leaveRequest.create({
      data: {
        employeeId,
        type: leave.type,
        startDate: dateDaysFromNow(leave.from),
        endDate: dateDaysFromNow(leave.to),
        days: leave.days,
        reason: leave.reason,
        status: leave.status,
        reviewerId: leave.status === 'PENDING' ? undefined : users.get('hr@hrms.com')?.id,
        reviewedAt: leave.status === 'PENDING' ? undefined : dateDaysFromNow(-1),
      },
    });
    if (leave.status === 'APPROVED') {
      const key = `${employeeId}-${leave.type}`;
      usedByEmployeeType.set(key, (usedByEmployeeType.get(key) ?? 0) + leave.days);
    }
  }

  const currentYear = new Date().getUTCFullYear();
  for (const employee of employeeRecords.values()) {
    for (const [type, total] of [
      ['ANNUAL', 18],
      ['SICK', 10],
      ['CASUAL', 12],
    ] as const) {
      await prisma.leaveBalance.create({
        data: {
          employeeId: employee.id,
          year: currentYear,
          type,
          total,
          used: usedByEmployeeType.get(`${employee.id}-${type}`) ?? 0,
        },
      });
    }
  }

  const activityActor = users.get('hr@hrms.com')!.id;
  const activities = [
    ['LOGIN', 'Auth', 'hr@hrms.com', 'HR Manager signed in'],
    ['CREATE', 'Employee', 'EMP-024', 'Added Engineering Intern Zoe Adams'],
    ['UPDATE', 'Employee', 'EMP-022', 'Updated employment status to On Leave'],
    ['CREATE', 'Department', 'DEP-OPS', 'Created Operations department'],
    ['APPROVE', 'LeaveRequest', 'EMP-004', 'Approved 2 days of sick leave'],
    ['CREATE', 'Attendance', 'EMP-003', 'Recorded daily attendance'],
  ];
  for (const [action, entity, entityId, description] of activities) {
    await prisma.activityLog.create({
      data: { actorId: activityActor, action, entity, entityId, description },
    });
  }

  console.log(
    `Seed complete: ${employees.length} employees, ${departmentRecords.length} departments, ${attendanceCount} attendance records, ${leaveSeeds.length} leave requests, ${accountSeeds.length} users.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
