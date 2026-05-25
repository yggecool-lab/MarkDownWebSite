import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { PageQueryDto } from '../common/pagination.dto';
import { ChapterProgressDto } from './dto';
import { CoursesService } from './courses.service';

@ApiBearerAuth()
@ApiTags('Courses')
@Controller()
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get('courses')
  list(@CurrentUser() user: { sub: string }, @Query() query: PageQueryDto) {
    return this.courses.list(user.sub, query);
  }

  @Get('courses/:id')
  get(@Param('id') id: string) {
    return this.courses.getCourse(id);
  }

  @Get('courses/:id/chapters')
  chapters(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.courses.chapters(id, user.sub);
  }

  @Get('chapters/:id')
  chapter(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.courses.getChapter(id, user.sub);
  }

  @Post('chapters/:id/progress')
  progress(
    @Param('id') id: string,
    @CurrentUser() user: { sub: string },
    @Body() dto: ChapterProgressDto,
  ) {
    return this.courses.progress(id, user.sub, dto);
  }

  @Post('chapters/:id/favorite')
  favorite(@Param('id') id: string, @CurrentUser() user: { sub: string }) {
    return this.courses.favorite(id, user.sub);
  }
}
