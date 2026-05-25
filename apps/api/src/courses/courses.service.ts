import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import { CourseStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { pageArgs, PageQueryDto } from '../common/pagination.dto';
import { ChapterProgressDto } from './dto';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: PageQueryDto) {
    const where = {
      status: CourseStatus.PUBLISHED,
      deletedAt: null,
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' as const } },
              { summary: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.course.findMany({
        where,
        ...pageArgs(query),
        orderBy: { order: 'asc' },
        include: {
          chapters: {
            where: { deletedAt: null, status: CourseStatus.PUBLISHED },
            select: { id: true },
          },
        },
      }),
      this.prisma.course.count({ where }),
    ]);
    const progress = await this.prisma.learningProgress.groupBy({
      by: ['courseId'],
      where: { userId, completed: true },
      _count: true,
    });
    const progressByCourse = new Map(progress.map((item) => [item.courseId, item._count]));
    return {
      items: items.map((course) => ({
        ...course,
        chapterCount: course.chapters.length,
        progress: course.chapters.length
          ? Math.round(((progressByCourse.get(course.id) ?? 0) / course.chapters.length) * 100)
          : 0,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async getCourse(id: string) {
    const course = await this.prisma.course.findFirst({
      where: { id, deletedAt: null, status: CourseStatus.PUBLISHED },
    });
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async chapters(courseId: string, userId: string) {
    await this.getCourse(courseId);
    const chapters = await this.prisma.chapter.findMany({
      where: { courseId, deletedAt: null, status: CourseStatus.PUBLISHED },
      orderBy: { order: 'asc' },
      include: {
        progress: { where: { userId } },
        favorites: { where: { userId } },
      },
    });
    return chapters.map((chapter) => ({
      ...chapter,
      completed: chapter.progress[0]?.completed ?? false,
      favorite: chapter.favorites.length > 0,
    }));
  }

  async getChapter(id: string, userId: string) {
    const chapter = await this.prisma.chapter.findFirst({
      where: { id, deletedAt: null, status: CourseStatus.PUBLISHED },
      include: { progress: { where: { userId } }, favorites: { where: { userId } } },
    });
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    await this.prisma.learningEvent.create({
      data: { userId, courseId: chapter.courseId, chapterId: chapter.id, type: 'chapter.open' },
    });
    return {
      ...chapter,
      markdown: sanitizeHtml(chapter.markdown, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          'h1',
          'h2',
          'img',
          'pre',
          'code',
          'span',
        ]),
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          code: ['class'],
          span: ['class'],
          img: ['src', 'alt'],
        },
      }),
      completed: chapter.progress[0]?.completed ?? false,
      favorite: chapter.favorites.length > 0,
    };
  }

  async progress(chapterId: string, userId: string, dto: ChapterProgressDto) {
    const chapter = await this.prisma.chapter.findFirst({
      where: { id: chapterId, deletedAt: null },
    });
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    const completed = dto.completed ?? false;
    const progress = await this.prisma.learningProgress.upsert({
      where: { userId_chapterId: { userId, chapterId } },
      create: {
        userId,
        chapterId,
        courseId: chapter.courseId,
        completed,
        completedAt: completed ? new Date() : null,
        lastPosition: dto.lastPosition ?? 0,
        durationSeconds: dto.durationSeconds ?? 0,
      },
      update: {
        completed,
        completedAt: completed ? new Date() : undefined,
        lastPosition: dto.lastPosition,
        durationSeconds: { increment: dto.durationSeconds ?? 0 },
      },
    });
    if (completed) {
      await this.prisma.userPointLog.create({
        data: { userId, source: 'chapter.complete', points: 10, xp: 20, reason: chapter.title },
      });
      await this.prisma.user.update({
        where: { id: userId },
        data: { points: { increment: 10 }, xp: { increment: 20 } },
      });
    }
    return progress;
  }

  async favorite(chapterId: string, userId: string) {
    const chapter = await this.prisma.chapter.findFirst({
      where: { id: chapterId, deletedAt: null },
    });
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    const exists = await this.prisma.favorite.findUnique({
      where: { userId_chapterId: { userId, chapterId } },
    });
    if (exists) {
      await this.prisma.favorite.delete({ where: { id: exists.id } });
      return { favorite: false };
    }
    await this.prisma.favorite.create({ data: { userId, chapterId } });
    return { favorite: true };
  }

  async assertCourseVisible(courseId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id: courseId, status: CourseStatus.PUBLISHED, deletedAt: null },
    });
    if (!course) {
      throw new ForbiddenException('Course is not available');
    }
  }
}
