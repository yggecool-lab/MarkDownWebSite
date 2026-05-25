'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AdminShell } from '../../../components/admin-shell';
import { api } from '../../../lib/api';

export default function AnalyticsPage() {
  const query = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => api<any>('/admin/analytics'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">错题与学习分析</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>高频错题</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="overflow-auto text-xs">
              {JSON.stringify(query.data?.wrongQuestions ?? [], null, 2)}
            </pre>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>试卷通过与均分</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="overflow-auto text-xs">
              {JSON.stringify(query.data?.papers ?? [], null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
