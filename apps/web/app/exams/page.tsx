'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Clock, FileQuestion } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api, PageResult } from '../../lib/api';
import { ErrorState, LoadingState } from '../../components/status';

export default function ExamsPage() {
  const query = useQuery({
    queryKey: ['papers'],
    queryFn: () => api<PageResult<any>>('/exam-papers'),
  });
  const papers = query.data?.items ?? [];
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">在线考试</h1>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {papers.map((paper) => (
            <Card key={paper.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileQuestion className="h-5 w-5 text-brand-600" />
                  {paper.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-sm text-slate-500">{paper.description}</p>
                <div className="mb-4 flex gap-4 text-sm text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {paper.durationMin} 分钟
                  </span>
                  <span>及格线 {paper.passScore}</span>
                  <span>{paper.questions.length} 题</span>
                </div>
                <Button asChild>
                  <Link href={`/exams/${paper.id}/start`}>开始考试</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
