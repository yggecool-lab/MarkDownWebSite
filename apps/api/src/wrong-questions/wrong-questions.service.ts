import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MasteryStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PageQueryDto, pageArgs } from '../common/pagination.dto';

@Injectable()
export class WrongQuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(userId: string, query: PageQueryDto) {
    const where = { userId };
    const [items, total] = await Promise.all([
      this.prisma.wrongQuestion.findMany({
        where,
        ...pageArgs(query),
        include: { question: { include: { options: true, chapter: true, course: true } } },
        orderBy: [{ status: 'asc' }, { weight: 'desc' }],
      }),
      this.prisma.wrongQuestion.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async review(userId: string, id: string) {
    const item = await this.getOwned(userId, id);
    return this.prisma.wrongQuestion.update({
      where: { id },
      data: { status: MasteryStatus.REVIEWING, weight: Math.max(1, item.weight - 1) },
    });
  }

  async mastered(userId: string, id: string) {
    await this.getOwned(userId, id);
    return this.prisma.wrongQuestion.update({
      where: { id },
      data: { status: MasteryStatus.MASTERED, masteredAt: new Date(), weight: 0 },
    });
  }

  private async getOwned(userId: string, id: string) {
    const item = await this.prisma.wrongQuestion.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException('Wrong question not found');
    }
    if (item.userId !== userId) {
      throw new ForbiddenException('Cannot access this wrong question');
    }
    return item;
  }
}
