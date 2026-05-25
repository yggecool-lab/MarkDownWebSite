'use client';

import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../../components/app-shell';
import { api } from '../../../lib/api';
import { ErrorState, LoadingState } from '../../../components/status';

export default function AttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['attempt', attemptId],
    queryFn: () => api<any>(`/exam-attempts/${attemptId}`),
    refetchInterval: 15_000,
  });
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const secondsLeft = useMemo(
    () =>
      query.data
        ? Math.max(0, Math.floor((new Date(query.data.expiresAt).getTime() - Date.now()) / 1000))
        : 0,
    [query.data],
  );
  const save = useMutation({
    mutationFn: ({ questionId, answer }: { questionId: string; answer: string[] }) =>
      api(`/exam-attempts/${attemptId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ questionId, answer }),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['attempt', attemptId] }),
  });
  const submit = useMutation({
    mutationFn: () =>
      api<any>(`/exam-attempts/${attemptId}/submit`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: () => router.push(`/exam-attempts/${attemptId}/result`),
  });

  useEffect(() => {
    if (query.data && secondsLeft === 0 && query.data.status === 'IN_PROGRESS') submit.mutate();
  }, [query.data, secondsLeft]);

  if (query.isLoading)
    return (
      <AppShell>
        <LoadingState />
      </AppShell>
    );
  if (query.isError)
    return (
      <AppShell>
        <ErrorState error={query.error} />
      </AppShell>
    );

  return (
    <AppShell>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-normal">{query.data.paper.title}</h1>
        <div className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white">
          剩余 {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
        </div>
      </div>
      <div className="space-y-4">
        {query.data.paper.questions.map((item: any, index: number) => {
          const q = item.question;
          const selected = answers[q.id] ?? [];
          return (
            <Card key={q.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  {index + 1}. {q.stem}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {q.options.map((option: any) => (
                  <label
                    key={option.id}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 p-3 dark:border-slate-800"
                  >
                    <input
                      type={q.type === 'MULTI' ? 'checkbox' : 'radio'}
                      name={q.id}
                      value={option.label}
                      checked={selected.includes(option.label)}
                      onChange={(event) => {
                        const next =
                          q.type === 'MULTI'
                            ? event.target.checked
                              ? [...selected, option.label]
                              : selected.filter((value) => value !== option.label)
                            : [option.label];
                        setAnswers((prev) => ({ ...prev, [q.id]: next }));
                        save.mutate({ questionId: q.id, answer: next });
                      }}
                    />
                    <span>
                      {option.label}. {option.content}
                    </span>
                  </label>
                ))}
                {q.type === 'SHORT' ? (
                  <textarea
                    className="min-h-28 w-full rounded-md border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-slate-950"
                    onBlur={(event) =>
                      save.mutate({ questionId: q.id, answer: [event.target.value] })
                    }
                    placeholder="请输入简答内容"
                  />
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="sticky bottom-4 mt-6 flex justify-end">
        <Button variant="destructive" onClick={() => confirm('确认交卷？') && submit.mutate()}>
          提交试卷
        </Button>
      </div>
    </AppShell>
  );
}
