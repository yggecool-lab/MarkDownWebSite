import { Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { PageQueryDto } from '../common/pagination.dto';
import { WrongQuestionsService } from './wrong-questions.service';

@ApiBearerAuth()
@ApiTags('Wrong Questions')
@Controller('wrong-questions')
export class WrongQuestionsController {
  constructor(private readonly wrongQuestions: WrongQuestionsService) {}

  @Get('me')
  listMine(@CurrentUser() user: { sub: string }, @Query() query: PageQueryDto) {
    return this.wrongQuestions.listMine(user.sub, query);
  }

  @Post(':id/review')
  review(@CurrentUser() user: { sub: string }, @Param('id') id: string) {
    return this.wrongQuestions.review(user.sub, id);
  }

  @Patch(':id/mastered')
  mastered(@CurrentUser() user: { sub: string }, @Param('id') id: string) {
    return this.wrongQuestions.mastered(user.sub, id);
  }
}
