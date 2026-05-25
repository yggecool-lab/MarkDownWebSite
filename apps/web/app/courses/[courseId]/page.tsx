'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Circle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../../components/app-shell';
import { api } from '../../../lib/api';
import { ErrorState, LoadingState } from '../../../components/status';

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const course = useQuery({
    queryKey: ['course', courseId],
    queryFn: () => api<any>(`/courses/${courseId}`),
  });
  const chapters = useQuery({
    queryKey: ['chapters', courseId],
    queryFn: () => api<any[]>(`/courses/${courseId}/chapters`),
  });
  const chapterItems = chapters.data ?? [];
  return (
    <AppShell>
      {course.isLoading || chapters.isLoading ? (
        <LoadingState />
      ) : course.isError || chapters.isError ? (
        <ErrorState error={course.error ?? chapters.error} />
      ) : (
        <div>
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-normal">{course.data.title}</h1>
            <p className="text-sm text-slate-500">{course.data.summary}</p>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>章节目录</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {chapterItems.map((chapter) => (
                <Link
                  key={chapter.id}
                  href={`/chapters/${chapter.id}`}
                  className="flex items-center justify-between rounded-md border border-slate-200 p-3 hover:border-brand-500 dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    {chapter.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-brand-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-400" />
                    )}
                    <div>
                      <div className="font-medium">{chapter.title}</div>
                      <div className="text-sm text-slate-500">{chapter.summary}</div>
                    </div>
                  </div>
                  <span className="text-sm text-slate-500">{chapter.estimatedMinutes} 分钟</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
