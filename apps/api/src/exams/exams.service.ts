import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import type { Queue } from 'bullmq';
import { AttemptStatus, CourseStatus, QuestionType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { pageArgs, PageQueryDto } from '../common/pagination.dto';
import { addMinutes } from '../common/time';
import { SaveAnswerDto } from './dto';

@Injectable()
export class ExamsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('analytics') private readonly analyticsQueue: Queue,
  ) {}

  async papers(query: PageQueryDto) {
    const where = {
      status: CourseStatus.PUBLISHED,
      deletedAt: null,
      ...(query.search ? { title: { contains: query.search, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.examPaper.findMany({
        where,
        ...pageArgs(query),
        include: {
          course: { select: { id: true, title: true } },
          questions: { select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.examPaper.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async start(userId: string, paperId: string) {
    const paper = await this.prisma.examPaper.findFirst({
      where: { id: paperId, deletedAt: null, status: CourseStatus.PUBLISHED },
      include: {
        questions: {
          include: { question: { include: { options: true } } },
          orderBy: { order: 'asc' },
        },
      },
    });
    if (!paper) {
      throw new NotFoundException('Exam paper not found');
    }
    const now = new Date();
    if ((paper.activeFrom && paper.activeFrom > now) || (paper.activeTo && paper.activeTo < now)) {
      throw new BadRequestException('Exam paper is not active');
    }
    if (paper.maxAttempts > 0) {
      const attempts = await this.prisma.examAttempt.count({
        where: { userId, paperId, status: AttemptStatus.SUBMITTED },
      });
      if (attempts >= paper.maxAttempts) {
        throw new BadRequestException('Maximum attempts reached');
      }
    }
    const totalScore = paper.questions.reduce((sum, item) => sum + item.score, 0);
    return this.prisma.examAttempt.create({
      data: {
        userId,
        paperId,
        expiresAt: addMinutes(now, paper.durationMin),
        totalScore,
      },
      include: { paper: true },
    });
  }

  async getAttempt(userId: string, attemptId: string) {
    const attempt = await this.prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        paper: {
          include: {
            questions: {
              orderBy: { order: 'asc' },
              include: { question: { include: { options: { orderBy: { order: 'asc' } } } } },
            },
          },
        },
        answers: { include: { question: { include: { options: { orderBy: { order: 'asc' } } } } } },
      },
    });
    if (!attempt) {
      throw new NotFoundException('Attempt not found');
    }
    if (attempt.userId !== userId) {
      throw new ForbiddenException('Cannot access this attempt');
    }
    return attempt;
  }

  async answer(userId: string, attemptId: string, dto: SaveAnswerDto) {
    const attempt = await this.getAttempt(userId, attemptId);
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Attempt has been submitted');
    }
    if (attempt.expiresAt < new Date()) {
      await this.prisma.examAttempt.update({
        where: { id: attemptId },
        data: { status: AttemptStatus.EXPIRED },
      });
      throw new BadRequestException('Attempt has expired');
    }
    const question = attempt.paper.questions.find((item) => item.questionId === dto.questionId);
    if (!question) {
      throw new BadRequestException('Question is not in this paper');
    }
    return this.prisma.examAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId: dto.questionId } },
      create: { attemptId, questionId: dto.questionId, answer: (dto.answer ?? []) as any },
      update: { answer: (dto.answer ?? []) as any },
    });
  }

  async submit(userId: string, attemptId: string) {
    const attempt = await this.getAttempt(userId, attemptId);
    if (attempt.status !== AttemptStatus.IN_PROGRESS) {
      return attempt;
    }
    const now = new Date();
    const answersByQuestion = new Map(attempt.answers.map((answer) => [answer.questionId, answer]));
    let score = 0;
    let correctCount = 0;

    for (const paperQuestion of attempt.paper.questions) {
      const question = paperQuestion.question;
      const answer = answersByQuestion.get(question.id);
      const result = this.scoreQuestion(
        question.type,
        question.answer,
        answer?.answer,
        paperQuestion.score,
      );
      if (result.isCorrect) {
        correctCount += 1;
      } else {
        await this.prisma.wrongQuestion.upsert({
          where: { userId_questionId: { userId, questionId: question.id } },
          create: {
            userId,
            questionId: question.id,
            courseId: question.courseId,
            chapterId: question.chapterId,
            wrongCount: 1,
            weight: 5,
            lastWrongAt: now,
          },
          update: {
            wrongCount: { increment: 1 },
            weight: { increment: 1 },
            lastWrongAt: now,
            status: 'REVIEWING',
          },
        });
      }
      score += result.score;
      await this.prisma.examAnswer.upsert({
        where: { attemptId_questionId: { attemptId, questionId: question.id } },
        create: {
          attemptId,
          questionId: question.id,
          answer: answer?.answer ?? [],
          isCorrect: result.isCorrect,
          score: result.score,
        },
        update: { isCorrect: result.isCorrect, score: result.score },
      });
    }

    const durationSec = Math.max(
      0,
      Math.floor((now.getTime() - attempt.startedAt.getTime()) / 1000),
    );
    const correctRate = attempt.paper.questions.length
      ? correctCount / attempt.paper.questions.length
      : 0;
    const updated = await this.prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        status: AttemptStatus.SUBMITTED,
        submittedAt: now,
        score,
        correctRate,
        durationSec,
        passed: score >= attempt.paper.passScore,
      },
      include: { paper: true, answers: { include: { question: { include: { options: true } } } } },
    });
    await this.prisma.userPointLog.create({
      data: {
        userId,
        source: 'exam.submit',
        points: updated.passed ? 30 : 10,
        xp: updated.passed ? 60 : 20,
        reason: updated.paper.title,
      },
    });
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        points: { increment: updated.passed ? 30 : 10 },
        xp: { increment: updated.passed ? 60 : 20 },
      },
    });
    await this.analyticsQueue.add('exam-submitted', { attemptId, userId });
    return updated;
  }

  listMine(userId: string) {
    return this.prisma.examAttempt.findMany({
      where: { userId },
      include: { paper: { select: { id: true, title: true, passScore: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  private scoreQuestion(type: QuestionType, expected: unknown, actual: unknown, maxScore: number) {
    const expectedArray = Array.isArray(expected)
      ? expected.map(String).sort()
      : [String(expected)];
    const actualArray = Array.isArray(actual)
      ? actual.map(String).sort()
      : actual == null
        ? []
        : [String(actual)];
    if (type === QuestionType.SHORT) {
      const text = actualArray.join(' ').trim();
      return { isCorrect: text.length >= 20, score: text.length >= 20 ? maxScore : 0 };
    }
    const isCorrect =
      expectedArray.length === actualArray.length &&
      expectedArray.every((item, index) => item === actualArray[index]);
    return { isCorrect, score: isCorrect ? maxScore : 0 };
  }
}
