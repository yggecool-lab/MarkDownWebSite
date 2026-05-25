import { IsArray, IsObject, IsOptional, IsString } from 'class-validator';

export class SaveAnswerDto {
  @IsString()
  questionId!: string;

  @IsOptional()
  @IsArray()
  answer?: unknown[];
}

export class SubmitAttemptDto {
  @IsOptional()
  @IsObject()
  meta?: Record<string, unknown>;
}
