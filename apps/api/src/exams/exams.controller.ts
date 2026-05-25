import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { PageQueryDto } from '../common/pagination.dto';
import { SaveAnswerDto } from './dto';
import { ExamsService } from './exams.service';

@ApiBearerAuth()
@ApiTags('Exams')
@Controller()
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}

  @Get('exam-papers')
  papers(@Query() query: PageQueryDto) {
    return this.exams.papers(query);
  }

  @Post('exam-papers/:id/start')
  start(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.exams.start(user.sub, id);
  }

  @Get('exam-attempts/me')
  listMine(@CurrentUser() user: { sub: string }) {
    return this.exams.listMine(user.sub);
  }

  @Get('exam-attempts/:id')
  getAttempt(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.exams.getAttempt(user.sub, id);
  }

  @Post('exam-attempts/:id/answer')
  answer(
    @Param('id') id: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: SaveAnswerDto,
  ) {
    return this.exams.answer(user.sub, id, dto);
  }

  @Post('exam-attempts/:id/submit')
  submit(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.exams.submit(user.sub, id);
  }
}
