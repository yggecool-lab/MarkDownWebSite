'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api, PageResult } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/status';

export default function CoursesPage() {
  const query = useQuery({
    queryKey: ['courses'],
    queryFn: () => api<PageResult<any>>('/courses'),
  });
  const courses = query.data?.items ?? [];
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">学习中心</h1>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : courses.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`}>
              <Card className="h-full transition hover:border-brand-500">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-brand-600" />
                    {course.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
                    {course.summary}
                  </p>
                  <div className="mb-3 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-2 rounded-full bg-brand-600"
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-500">
                    <span>{course.chapterCount} 章</span>
                    <Badge>{course.progress}%</Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
