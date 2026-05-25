import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AnalyticsProcessor } from './analytics.processor';
import { MailProcessor } from './mail.processor';

@Module({
  imports: [BullModule.registerQueue({ name: 'analytics' }, { name: 'mail' })],
  providers: [AnalyticsProcessor, MailProcessor],
})
export class QueueModule {}
