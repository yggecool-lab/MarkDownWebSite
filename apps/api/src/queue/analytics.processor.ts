import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';

@Processor('analytics')
export class AnalyticsProcessor extends WorkerHost {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ attemptId?: string; userId?: string }>) {
    if (job.name === 'exam-submitted' && job.data.attemptId) {
      const wrongCount = await this.prisma.examAnswer.count({
        where: { attemptId: job.data.attemptId, isCorrect: false },
      });
      await this.prisma.examAttempt.update({
        where: { id: job.data.attemptId },
        data: { analysis: { wrongCount, generatedAt: new Date().toISOString() } },
      });
    }
    if (job.name === 'learning-aggregate' && job.data.userId) {
      await this.prisma.learningEvent.create({
        data: { userId: job.data.userId, type: 'analytics.aggregate' },
      });
    }
  }
}
