'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../../../components/app-shell';
import { api } from '../../../../lib/api';
import { ErrorState, LoadingState } from '../../../../components/status';

export default function AttemptResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const query = useQuery({
    queryKey: ['attempt', attemptId],
    queryFn: () => api<any>(`/exam-attempts/${attemptId}`),
  });
  return (
    <AppShell>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>考试结果</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-4">
              <Result label="分数" value={query.data.score} />
              <Result label="正确率" value={`${Math.round(query.data.correctRate * 100)}%`} />
              <Result label="用时" value={`${Math.round(query.data.durationSec / 60)} 分钟`} />
              <Result label="状态" value={query.data.passed ? '已及格' : '未及格'} />
            </CardContent>
          </Card>
          {query.data.answers.map((answer: any) => (
            <Card key={answer.id}>
              <CardContent className="p-5">
                <div className="mb-2 font-medium">{answer.question.stem}</div>
                <div className={answer.isCorrect ? 'text-brand-700' : 'text-red-600'}>
                  {answer.isCorrect ? '回答正确' : '回答错误'}，得分 {answer.score}
                </div>
                <p className="mt-2 text-sm text-slate-500">{answer.question.explanation}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}

function Result({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md bg-slate-50 p-4 dark:bg-slate-900">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
