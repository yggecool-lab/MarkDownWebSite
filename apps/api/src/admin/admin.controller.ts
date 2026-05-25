import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/current-user.decorator';
import { PageQueryDto } from '../common/pagination.dto';
import { Permissions } from '../common/permissions.decorator';
import { AdminService } from './admin.service';
import {
  ChapterDto,
  CourseDto,
  CreateUserDto,
  PaperDto,
  QuestionDto,
  ResetUserPasswordDto,
  SystemConfigDto,
  UpdateUserDto,
} from './dto';

@ApiBearerAuth()
@ApiTags('Admin')
@Permissions('admin:access')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('users')
  @Permissions('user:manage')
  users(@Query() query: PageQueryDto) {
    return this.admin.users(query);
  }

  @Post('users')
  @Permissions('user:manage')
  createUser(@CurrentUser() actor: { sub: string; email: string }, @Body() dto: CreateUserDto) {
    return this.admin.createUser(actor, dto);
  }

  @Patch('users/:id')
  @Permissions('user:manage')
  updateUser(
    @CurrentUser() actor: { sub: string; email: string },
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.admin.updateUser(actor, id, dto);
  }

  @Post('users/:id/reset-password')
  @Permissions('user:manage')
  resetPassword(
    @CurrentUser() actor: { sub: string; email: string },
    @Param('id') id: string,
    @Body() dto: ResetUserPasswordDto,
  ) {
    return this.admin.resetPassword(actor, id, dto);
  }

  @Get('roles')
  @Permissions('role:manage')
  roles() {
    return this.admin.roles();
  }

  @Get('courses')
  @Permissions('course:manage')
  courses(@Query() query: PageQueryDto) {
    return this.admin.courses(query);
  }

  @Post('courses')
  @Permissions('course:manage')
  createCourse(@CurrentUser() actor: { sub: string; email: string }, @Body() dto: CourseDto) {
    return this.admin.createCourse(actor, dto);
  }

  @Patch('courses/:id')
  @Permissions('course:manage')
  updateCourse(
    @CurrentUser() actor: { sub: string; email: string },
    @Param('id') id: string,
    @Body() dto: Partial<CourseDto>,
  ) {
    return this.admin.updateCourse(actor, id, dto);
  }

  @Delete('courses/:id')
  @Permissions('course:manage')
  deleteCourse(@CurrentUser() actor: { sub: string; email: string }, @Param('id') id: string) {
    return this.admin.deleteCourse(actor, id);
  }

  @Get('courses/:courseId/chapters')
  @Permissions('course:manage')
  chapters(@Param('courseId') courseId: string) {
    return this.admin.chapters(courseId);
  }

  @Post('courses/:courseId/chapters')
  @Permissions('course:manage')
  createChapter(
    @CurrentUser() actor: { sub: string; email: string },
    @Param('courseId') courseId: string,
    @Body() dto: ChapterDto,
  ) {
    return this.admin.createChapter(actor, courseId, dto);
  }

  @Patch('chapters/:id')
  @Permissions('course:manage')
  updateChapter(
    @CurrentUser() actor: { sub: string; email: string },
    @Param('id') id: string,
    @Body() dto: Partial<ChapterDto>,
  ) {
    return this.admin.updateChapter(actor, id, dto);
  }

  @Get('questions')
  @Permissions('question:manage')
  questions(@Query() query: PageQueryDto) {
    return this.admin.questions(query);
  }

  @Post('questions')
  @Permissions('question:manage')
  createQuestion(@CurrentUser() actor: { sub: string; email: string }, @Body() dto: QuestionDto) {
    return this.admin.createQuestion(actor, dto);
  }

  @Get('papers')
  @Permissions('paper:manage')
  papers(@Query() query: PageQueryDto) {
    return this.admin.papers(query);
  }

  @Post('papers')
  @Permissions('paper:manage')
  createPaper(@CurrentUser() actor: { sub: string; email: string }, @Body() dto: PaperDto) {
    return this.admin.createPaper(actor, dto);
  }

  @Get('exam-attempts')
  @Permissions('exam:read')
  examAttempts(@Query() query: PageQueryDto) {
    return this.admin.examAttempts(query);
  }

  @Get('analytics')
  @Permissions('analytics:read')
  analytics() {
    return this.admin.analytics();
  }

  @Get('system-config')
  @Permissions('system:manage')
  systemConfigs() {
    return this.admin.systemConfigs();
  }

  @Post('system-config')
  @Permissions('system:manage')
  upsertSystemConfig(
    @CurrentUser() actor: { sub: string; email: string },
    @Body() dto: SystemConfigDto,
  ) {
    return this.admin.upsertSystemConfig(actor, dto);
  }

  @Get('audit-logs')
  @Permissions('audit:read')
  auditLogs(@Query() query: PageQueryDto) {
    return this.admin.auditLogs(query);
  }
}
