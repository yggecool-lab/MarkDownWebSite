'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AdminShell } from '../../../components/admin-shell';
import { api } from '../../../lib/api';

export default function AdminDashboardPage() {
  const query = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => api<any>('/dashboard/admin'),
  });
  const data = query.data;
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">管理首页</h1>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="用户数" value={data?.users ?? '-'} />
        <Stat label="课程数" value={data?.courses ?? '-'} />
        <Stat label="考试数" value={data?.attempts ?? '-'} />
        <Stat label="通过率" value={`${data?.passRate ?? 0}%`} />
      </div>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>高频错题 Top</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data?.wrongTop?.map((item: any) => (
            <div key={item.id} className="rounded-md bg-slate-50 p-3 text-sm dark:bg-slate-900">
              {item.question.stem} · {item.wrongCount} 次
            </div>
          ))}
        </CardContent>
      </Card>
    </AdminShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="text-sm text-slate-500">{label}</div>
        <div className="text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}
