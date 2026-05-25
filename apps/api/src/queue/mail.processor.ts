import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';

@Processor('mail')
export class MailProcessor extends WorkerHost {
  async process(job: Job<{ email: string; token?: string }>) {
    console.log(
      JSON.stringify({
        level: 'info',
        msg: 'mock email sent',
        queue: 'mail',
        name: job.name,
        email: job.data.email,
        token: job.data.token,
      }),
    );
  }
}
