import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { PracticeSubmissionDto } from './dto';
import { PracticeService } from './practice.service';

@ApiBearerAuth()
@ApiTags('Practice')
@Controller('practice')
export class PracticeController {
  constructor(private readonly practice: PracticeService) {}

  @Post('submissions')
  submit(@CurrentUser() user: { sub: string }, @Body() dto: PracticeSubmissionDto) {
    return this.practice.submit(user.sub, dto);
  }

  @Get('submissions/me')
  listMine(@CurrentUser() user: { sub: string }) {
    return this.practice.listMine(user.sub);
  }
}
