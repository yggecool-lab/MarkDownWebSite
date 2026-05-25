'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Clock, Flame, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api } from '../../lib/api';
import { ErrorState, LoadingState } from '../../components/status';

export default function DashboardPage() {
  const query = useQuery({ queryKey: ['dashboard'], queryFn: () => api<any>('/dashboard/me') });
  return (
    <AppShell>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-normal">学习总览</h1>
          <p className="text-sm text-slate-500">继续学习、考试与错题复习都在这里。</p>
        </div>
        <Button asChild>
          <Link href="/courses">继续学习</Link>
        </Button>
      </div>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-4">
            <Stat icon={BookOpen} label="完成章节" value={query.data.completedChapters} />
            <Stat icon={Trophy} label="错题数量" value={query.data.wrongCount} />
            <Stat
              icon={Clock}
              label="学习时长"
              value={`${Math.round(query.data.totalLearningSeconds / 60)} 分钟`}
            />
            <Stat
              icon={Flame}
              label="等级 / XP"
              value={`Lv.${query.data.user.level} / ${query.data.user.xp}`}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle>今日任务</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-3">
              {query.data.todayTasks.map((task: string) => (
                <div key={task} className="rounded-md bg-slate-50 p-3 text-sm dark:bg-slate-900">
                  {task}
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>最近考试</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {query.data.recentAttempts.map((attempt: any) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between border-b border-slate-100 py-2 text-sm last:border-0 dark:border-slate-800"
                >
                  <span>{attempt.paper.title}</span>
                  <span className={attempt.passed ? 'text-brand-700' : 'text-slate-500'}>
                    {attempt.score} 分
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="rounded-lg bg-brand-50 p-3 text-brand-700 dark:bg-brand-700/20">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm text-slate-500">{label}</div>
          <div className="text-xl font-semibold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
