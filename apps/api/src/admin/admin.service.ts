import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PageQueryDto, pageArgs } from '../common/pagination.dto';
import {
  ChapterDto,
  CourseDto,
  CreateUserDto,
  PaperDto,
  QuestionDto,
  ResetUserPasswordDto,
  SystemConfigDto,
  UpdateUserDto,
} from './dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async users(query: PageQueryDto) {
    const where = query.search
      ? {
          OR: [
            { email: { contains: query.search, mode: 'insensitive' as const } },
            { name: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        ...pageArgs(query),
        orderBy: { createdAt: 'desc' },
        include: { roles: { include: { role: true } } },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async createUser(actor: Actor, dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new BadRequestException('Email already exists');
    const roles = await this.findRoles(dto.roles?.length ? dto.roles : ['student']);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash: await argon2.hash(dto.password),
        roles: { create: roles.map((role) => ({ roleId: role.id })) },
      },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.user.create',
      targetType: 'User',
      targetId: user.id,
    });
    return user;
  }

  async updateUser(actor: Actor, id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id },
      data: { name: dto.name, status: dto.status },
    });
    if (dto.roles) {
      const roles = await this.findRoles(dto.roles);
      await this.prisma.$transaction([
        this.prisma.userRole.deleteMany({ where: { userId: id } }),
        ...roles.map((role) =>
          this.prisma.userRole.create({ data: { userId: id, roleId: role.id } }),
        ),
      ]);
    }
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.user.update',
      targetType: 'User',
      targetId: id,
    });
    return user;
  }

  async resetPassword(actor: Actor, id: string, dto: ResetUserPasswordDto) {
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await argon2.hash(dto.password) },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId: id },
      data: { revokedAt: new Date() },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.user.reset_password',
      targetType: 'User',
      targetId: id,
    });
    return { ok: true };
  }

  roles() {
    return this.prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { code: 'asc' },
    });
  }

  async courses(query: PageQueryDto) {
    const where = query.search
      ? { title: { contains: query.search, mode: 'insensitive' as const } }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        ...pageArgs(query),
        include: { chapters: true },
        orderBy: { order: 'asc' },
      }),
      this.prisma.course.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async createCourse(actor: Actor, dto: CourseDto) {
    const course = await this.prisma.course.create({ data: dto as any });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.course.create',
      targetType: 'Course',
      targetId: course.id,
    });
    return course;
  }

  async updateCourse(actor: Actor, id: string, dto: Partial<CourseDto>) {
    const course = await this.prisma.course.update({ where: { id }, data: dto as any });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.course.update',
      targetType: 'Course',
      targetId: id,
    });
    return course;
  }

  async deleteCourse(actor: Actor, id: string) {
    await this.prisma.course.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'OFFLINE' },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.course.delete',
      targetType: 'Course',
      targetId: id,
    });
    return { ok: true };
  }

  chapters(courseId: string) {
    return this.prisma.chapter.findMany({
      where: { courseId, deletedAt: null },
      orderBy: { order: 'asc' },
    });
  }

  async createChapter(actor: Actor, courseId: string, dto: ChapterDto) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    const chapter = await this.prisma.chapter.create({
      data: {
        ...(dto as any),
        courseId,
        revisions: {
          create: { title: dto.title, markdown: dto.markdown, version: 1, editorId: actor.sub },
        },
      },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.chapter.create',
      targetType: 'Chapter',
      targetId: chapter.id,
    });
    return chapter;
  }

  async updateChapter(actor: Actor, id: string, dto: Partial<ChapterDto>) {
    const existing = await this.prisma.chapter.findUnique({
      where: { id },
      include: { revisions: true },
    });
    if (!existing) throw new NotFoundException('Chapter not found');
    const chapter = await this.prisma.chapter.update({ where: { id }, data: dto as any });
    if (dto.markdown || dto.title) {
      const version = existing.revisions.length + 1;
      await this.prisma.chapterVersion.create({
        data: {
          chapterId: id,
          title: dto.title ?? existing.title,
          markdown: dto.markdown ?? existing.markdown,
          version,
          editorId: actor.sub,
        },
      });
    }
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.chapter.update',
      targetType: 'Chapter',
      targetId: id,
    });
    return chapter;
  }

  async questions(query: PageQueryDto) {
    const where = query.search
      ? { stem: { contains: query.search, mode: 'insensitive' as const } }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.question.findMany({
        where,
        ...pageArgs(query),
        include: { options: true, chapter: true, course: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.question.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async createQuestion(actor: Actor, dto: QuestionDto) {
    const question = await this.prisma.question.create({
      data: {
        courseId: dto.courseId,
        chapterId: dto.chapterId,
        type: dto.type,
        difficulty: dto.difficulty,
        stem: dto.stem,
        answer: dto.answer as any,
        explanation: dto.explanation,
        options: {
          create: dto.options?.map((option, index) => ({ ...option, order: index })) ?? [],
        },
      },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.question.create',
      targetType: 'Question',
      targetId: question.id,
    });
    return question;
  }

  async papers(query: PageQueryDto) {
    const [items, total] = await Promise.all([
      this.prisma.examPaper.findMany({
        ...pageArgs(query),
        include: { questions: true, course: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.examPaper.count(),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async createPaper(actor: Actor, dto: PaperDto) {
    const paper = await this.prisma.examPaper.create({
      data: {
        courseId: dto.courseId,
        title: dto.title,
        description: dto.description,
        mode: dto.mode ?? 'FIXED',
        durationMin: dto.durationMin,
        passScore: dto.passScore,
        maxAttempts: dto.maxAttempts ?? 0,
        questions: {
          create: dto.questionIds.map((questionId, index) => ({
            questionId,
            order: index,
            score: 10,
          })),
        },
      },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.paper.create',
      targetType: 'ExamPaper',
      targetId: paper.id,
    });
    return paper;
  }

  examAttempts(query: PageQueryDto) {
    return this.prisma.examAttempt.findMany({
      ...pageArgs(query),
      include: { user: { select: { email: true, name: true } }, paper: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  analytics() {
    return Promise.all([
      this.prisma.wrongQuestion.groupBy({
        by: ['questionId'],
        _sum: { wrongCount: true },
        orderBy: { _sum: { wrongCount: 'desc' } },
        take: 10,
      }),
      this.prisma.examAttempt.groupBy({
        by: ['paperId'],
        _avg: { score: true, correctRate: true },
        _count: true,
      }),
    ]).then(([wrongQuestions, papers]) => ({ wrongQuestions, papers }));
  }

  systemConfigs() {
    return this.prisma.systemConfig.findMany({ orderBy: [{ category: 'asc' }, { key: 'asc' }] });
  }

  async upsertSystemConfig(actor: Actor, dto: SystemConfigDto) {
    const item = await this.prisma.systemConfig.upsert({
      where: { key: dto.key },
      create: {
        key: dto.key,
        value: dto.value as any,
        category: dto.category ?? 'general',
        public: dto.public ?? false,
      },
      update: { value: dto.value as any, category: dto.category, public: dto.public },
    });
    await this.audit.write({
      actorId: actor.sub,
      actorEmail: actor.email,
      action: 'admin.system_config.upsert',
      targetType: 'SystemConfig',
      targetId: item.id,
    });
    return item;
  }

  auditLogs(query: PageQueryDto) {
    return this.prisma.auditLog.findMany({ ...pageArgs(query), orderBy: { createdAt: 'desc' } });
  }

  private async findRoles(codes: string[]) {
    const roles = await this.prisma.role.findMany({ where: { code: { in: codes } } });
    if (roles.length !== codes.length) throw new BadRequestException('Invalid role code');
    return roles;
  }
}

interface Actor {
  sub: string;
  email: string;
}
