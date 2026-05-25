import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string) {
    const [user, courses, completed, attempts, wrongCount, duration] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { xp: true, level: true, points: true, name: true },
      }),
      this.prisma.course.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      this.prisma.learningProgress.count({ where: { userId, completed: true } }),
      this.prisma.examAttempt.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { paper: true },
      }),
      this.prisma.wrongQuestion.count({ where: { userId, status: { not: 'MASTERED' } } }),
      this.prisma.learningProgress.aggregate({
        where: { userId },
        _sum: { durationSeconds: true },
      }),
    ]);
    const scores = attempts
      .filter((attempt) => attempt.status === 'SUBMITTED')
      .map((attempt) => attempt.score);
    return {
      user,
      courseCount: courses,
      completedChapters: completed,
      recentAttempts: attempts,
      wrongCount,
      totalLearningSeconds: duration._sum.durationSeconds ?? 0,
      examCount: scores.length,
      averageScore: scores.length
        ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
        : 0,
      highestScore: scores.length ? Math.max(...scores) : 0,
      todayTasks: ['完成 1 个章节', '复习 3 道错题', '提交 1 次即时练习'],
    };
  }

  async admin() {
    const [users, courses, attempts, activeToday, wrongTop, passCount] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.course.count({ where: { deletedAt: null } }),
      this.prisma.examAttempt.count(),
      this.prisma.learningEvent.count({
        where: { createdAt: { gte: new Date(Date.now() - 86_400_000) } },
      }),
      this.prisma.wrongQuestion.findMany({
        take: 10,
        orderBy: { wrongCount: 'desc' },
        include: { question: { select: { stem: true, type: true } } },
      }),
      this.prisma.examAttempt.count({ where: { passed: true } }),
    ]);
    return {
      users,
      courses,
      attempts,
      activeToday,
      passRate: attempts ? Math.round((passCount / attempts) * 100) : 0,
      wrongTop,
      trend: await this.prisma.learningEvent.groupBy({
        by: ['type'],
        _count: true,
        where: { createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } },
      }),
    };
  }
}
