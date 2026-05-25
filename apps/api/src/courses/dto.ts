import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class ChapterProgressDto {
  @IsOptional()
  @IsBoolean()
  completed?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  lastPosition?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationSeconds?: number;
}
