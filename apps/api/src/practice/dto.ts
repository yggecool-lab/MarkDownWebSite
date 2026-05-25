import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class PracticeSubmissionDto {
  @IsString()
  chapterId!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  preview?: string;

  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;
}
