import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { Difficulty, ExamMode, QuestionType } from '@prisma/client';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  name!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsArray()
  roles?: string[];
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  status?: 'ACTIVE' | 'DISABLED';

  @IsOptional()
  @IsArray()
  roles?: string[];
}

export class ResetUserPasswordDto {
  @IsString()
  @MinLength(8)
  password!: string;
}

export class CourseDto {
  @IsString()
  title!: string;

  @IsString()
  slug!: string;

  @IsString()
  summary!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  status?: 'DRAFT' | 'PUBLISHED' | 'OFFLINE';

  @IsOptional()
  @IsArray()
  tags?: string[];
}

export class ChapterDto {
  @IsString()
  title!: string;

  @IsString()
  slug!: string;

  @IsString()
  markdown!: string;

  @IsOptional()
  @IsString()
  summary?: string;

  @IsOptional()
  @IsString()
  practicePrompt?: string;

  @IsOptional()
  @IsString()
  status?: 'DRAFT' | 'PUBLISHED' | 'OFFLINE';

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;
}

export class QuestionOptionDto {
  @IsString()
  label!: string;

  @IsString()
  content!: string;

  @IsBoolean()
  isCorrect!: boolean;
}

export class QuestionDto {
  @IsOptional()
  @IsString()
  courseId?: string;

  @IsOptional()
  @IsString()
  chapterId?: string;

  @IsEnum(QuestionType)
  type!: QuestionType;

  @IsEnum(Difficulty)
  difficulty!: Difficulty;

  @IsString()
  stem!: string;

  @IsArray()
  answer!: unknown[];

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsArray()
  options?: QuestionOptionDto[];
}

export class PaperDto {
  @IsOptional()
  @IsString()
  courseId?: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ExamMode)
  mode?: ExamMode;

  @IsInt()
  @Min(1)
  durationMin!: number;

  @IsInt()
  @Min(1)
  passScore!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxAttempts?: number;

  @IsArray()
  questionIds!: string[];
}

export class SystemConfigDto {
  @IsString()
  key!: string;

  @IsObject()
  value!: Record<string, unknown>;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsBoolean()
  public?: boolean;
}
