'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AdminShell } from '../../../components/admin-shell';
import { api } from '../../../lib/api';

export default function HealthPage() {
  const health = useQuery({
    queryKey: ['health-ready'],
    queryFn: () => api<any>('/health/ready'),
    refetchInterval: 10_000,
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">系统健康</h1>
      <Card>
        <CardHeader>
          <CardTitle>API / Database / Redis</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="text-sm">
            {JSON.stringify(health.data ?? { status: 'checking' }, null, 2)}
          </pre>
        </CardContent>
      </Card>
    </AdminShell>
  );
}
