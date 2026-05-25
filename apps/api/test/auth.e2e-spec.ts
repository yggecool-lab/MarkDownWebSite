import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as argon2 from 'argon2';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('API authorization integration', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let studentToken: string;
  let otherAttemptId: string;
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const adminEmail = `it-admin-${suffix}@example.com`;
  const studentEmail = `it-student-${suffix}@example.com`;
  const otherEmail = `it-other-${suffix}@example.com`;
  const disabledEmail = `it-disabled-${suffix}@example.com`;
  const password = 'Test123456!';

  beforeAll(async () => {
    process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET ?? 'integration-access-secret';
    process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? 'integration-refresh-secret';

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
    prisma = app.get(PrismaService);

    await ensureRolesAndPermissions();
    const student = await createUser(studentEmail, ['student']);
    const other = await createUser(otherEmail, ['student']);
    await createUser(adminEmail, ['super_admin']);
    await createUser(disabledEmail, ['student'], 'DISABLED');
    otherAttemptId = await createAttemptFor(other.id);

    adminToken = await login(adminEmail);
    studentToken = await login(studentEmail);
    expect(student.id).toBeTruthy();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('rejects unauthenticated user endpoints', async () => {
    await request(app.getHttpServer()).get('/courses').expect(401);
  });

  it('prevents students from accessing admin APIs', async () => {
    await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);
  });

  it('prevents students from reading another user exam attempt', async () => {
    await request(app.getHttpServer())
      .get(`/exam-attempts/${otherAttemptId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);
  });

  it('rotates refresh tokens and rejects reuse', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: studentEmail, password, device: 'integration' })
      .expect(201);
    const firstRefreshToken = payloadOf(loginResponse).refreshToken;

    const refreshResponse = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: firstRefreshToken })
      .expect(201);
    expect(payloadOf(refreshResponse).refreshToken).toBeTruthy();
    expect(payloadOf(refreshResponse).refreshToken).not.toEqual(firstRefreshToken);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: firstRefreshToken })
      .expect(401);

    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: payloadOf(refreshResponse).refreshToken })
      .expect(401);
  });

  it('rejects disabled users at login and token validation time', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: disabledEmail, password, device: 'integration' })
      .expect(401);

    const activeResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: studentEmail, password, device: 'integration' })
      .expect(201);
    await prisma.user.update({ where: { email: studentEmail }, data: { status: 'DISABLED' } });
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${payloadOf(activeResponse).accessToken}`)
      .expect(401);
    await prisma.user.update({ where: { email: studentEmail }, data: { status: 'ACTIVE' } });
  });

  it('allows super admin to access admin APIs', async () => {
    await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  async function login(email: string) {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password, device: 'integration' })
      .expect(201);
    return payloadOf(response).accessToken as string;
  }

  function payloadOf(response: request.Response) {
    return response.body.data ?? response.body;
  }

  async function createUser(
    email: string,
    roleCodes: string[],
    status: 'ACTIVE' | 'DISABLED' = 'ACTIVE',
  ) {
    const user = await prisma.user.upsert({
      where: { email },
      create: {
        email,
        name: email.split('@')[0] ?? email,
        status,
        passwordHash: await argon2.hash(password),
      },
      update: {
        status,
        passwordHash: await argon2.hash(password),
      },
    });
    const roles = await prisma.role.findMany({ where: { code: { in: roleCodes } } });
    await prisma.userRole.deleteMany({ where: { userId: user.id } });
    await prisma.userRole.createMany({
      data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
      skipDuplicates: true,
    });
    return user;
  }

  async function ensureRolesAndPermissions() {
    const permissions = [
      'admin:access',
      'dashboard:admin',
      'user:manage',
      'role:manage',
      'course:manage',
      'question:manage',
      'paper:manage',
      'exam:read',
      'analytics:read',
      'system:manage',
      'audit:read',
    ];
    for (const code of permissions) {
      await prisma.permission.upsert({
        where: { code },
        create: { code, name: code },
        update: {},
      });
    }
    await upsertRole('student', []);
    await upsertRole('super_admin', permissions);
  }

  async function upsertRole(code: string, permissionCodes: string[]) {
    const role = await prisma.role.upsert({
      where: { code },
      create: { code, name: code },
      update: {},
    });
    if (permissionCodes.length) {
      const permissions = await prisma.permission.findMany({
        where: { code: { in: permissionCodes } },
      });
      await prisma.rolePermission.createMany({
        data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
        skipDuplicates: true,
      });
    }
    return role;
  }

  async function createAttemptFor(userId: string) {
    const course = await prisma.course.create({
      data: {
        title: `Integration Course ${suffix}`,
        slug: `integration-course-${suffix}`,
        summary: 'integration',
        status: 'PUBLISHED',
      },
    });
    const chapter = await prisma.chapter.create({
      data: {
        courseId: course.id,
        title: `Integration Chapter ${suffix}`,
        slug: `integration-chapter-${suffix}`,
        markdown: '# Integration',
        status: 'PUBLISHED',
      },
    });
    const question = await prisma.question.create({
      data: {
        courseId: course.id,
        chapterId: chapter.id,
        type: 'SINGLE',
        difficulty: 'EASY',
        stem: `Integration question ${suffix}`,
        answer: ['A'],
        options: {
          create: [
            { label: 'A', content: 'A', isCorrect: true, order: 1 },
            { label: 'B', content: 'B', isCorrect: false, order: 2 },
          ],
        },
      },
    });
    const paper = await prisma.examPaper.create({
      data: {
        courseId: course.id,
        title: `Integration Paper ${suffix}`,
        durationMin: 30,
        passScore: 10,
        status: 'PUBLISHED',
        questions: { create: { questionId: question.id, score: 10, order: 1 } },
      },
    });
    const attempt = await prisma.examAttempt.create({
      data: {
        userId,
        paperId: paper.id,
        expiresAt: new Date(Date.now() + 30 * 60_000),
        totalScore: 10,
      },
    });
    return attempt.id;
  }
});
