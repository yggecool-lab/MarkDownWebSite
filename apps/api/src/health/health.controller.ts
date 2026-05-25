import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Public } from '../common/public.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  health() {
    return { status: 'ok', service: 'api', time: new Date().toISOString() };
  }

  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready() {
    await this.prisma.$queryRaw`SELECT 1`;
    const redis = new Redis(this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379');
    const pong = await redis.ping();
    redis.disconnect();
    return { status: 'ready', database: 'ok', redis: pong };
  }
}
