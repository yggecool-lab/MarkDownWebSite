import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PracticeSubmissionDto } from './dto';

@Injectable()
export class PracticeService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(userId: string, dto: PracticeSubmissionDto) {
    const chapter = await this.prisma.chapter.findFirst({
      where: { id: dto.chapterId, deletedAt: null },
    });
    if (!chapter) {
      throw new NotFoundException('Chapter not found');
    }
    return this.prisma.practiceSubmission.create({
      data: {
        userId,
        chapterId: dto.chapterId,
        content: dto.content,
        preview: dto.preview,
        isDraft: dto.isDraft ?? false,
      },
    });
  }

  listMine(userId: string) {
    return this.prisma.practiceSubmission.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { chapter: { select: { id: true, title: true, courseId: true } } },
    });
  }
}
