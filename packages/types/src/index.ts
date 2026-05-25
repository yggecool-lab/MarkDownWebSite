export type RoleCode = 'super_admin' | 'admin' | 'teacher' | 'student' | 'auditor';

export type QuestionType = 'single' | 'multi' | 'judge' | 'blank' | 'short';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type CourseStatus = 'draft' | 'published' | 'offline';

export interface ApiEnvelope<T> {
  requestId: string;
  data: T;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  roles: RoleCode[];
  xp: number;
  level: number;
}

export interface CourseSummary {
  id: string;
  title: string;
  slug: string;
  summary: string;
  progress?: number;
  chapterCount?: number;
}

export interface ChapterDetail {
  id: string;
  courseId: string;
  title: string;
  slug: string;
  markdown: string;
  order: number;
  completed?: boolean;
  favorite?: boolean;
}
