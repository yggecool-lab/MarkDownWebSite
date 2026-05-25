import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ExamsController } from './exams.controller';
import { ExamsService } from './exams.service';

@Module({
  imports: [BullModule.registerQueue({ name: 'analytics' })],
  controllers: [ExamsController],
  providers: [ExamsService],
})
export class ExamsModule {}
