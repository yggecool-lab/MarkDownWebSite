'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api } from '../../lib/api';
import { LoadingState } from '../../components/status';

export default function RecordsPage() {
  const attempts = useQuery({
    queryKey: ['attempts-me'],
    queryFn: () => api<any[]>('/exam-attempts/me'),
  });
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">学习记录</h1>
      {attempts.isLoading ? (
        <LoadingState />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>考试记录</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {attempts.data?.map((attempt) => (
              <div
                key={attempt.id}
                className="grid grid-cols-4 gap-3 border-b border-slate-100 py-3 text-sm last:border-0 dark:border-slate-800"
              >
                <span>{attempt.paper.title}</span>
                <span>{attempt.status}</span>
                <span>{attempt.score} 分</span>
                <span>{new Date(attempt.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
