'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api, PageResult } from '../../lib/api';
import { EmptyState, ErrorState, LoadingState } from '../../components/status';

export default function WrongQuestionsPage() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['wrong'],
    queryFn: () => api<PageResult<any>>('/wrong-questions/me'),
  });
  const mastered = useMutation({
    mutationFn: (id: string) => api(`/wrong-questions/${id}/mastered`, { method: 'PATCH' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['wrong'] }),
  });
  const wrongItems = query.data?.items ?? [];
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">错题本</h1>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : wrongItems.length === 0 ? (
        <EmptyState title="暂无错题" />
      ) : (
        <div className="space-y-3">
          {wrongItems.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5">
                <div className="mb-2 font-medium">{item.question.stem}</div>
                <p className="mb-3 text-sm text-slate-500">{item.question.explanation}</p>
                <div className="flex items-center justify-between text-sm">
                  <span>
                    错误次数 {item.wrongCount} · 状态 {item.status}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => mastered.mutate(item.id)}>
                    标记已掌握
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
