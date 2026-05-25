'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function AuditLogsPage() {
  const query = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => api<any[]>('/admin/audit-logs'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">审计日志</h1>
      <DataTable
        columns={['操作者', '动作', '目标', '时间']}
        rows={(query.data ?? []).map((log: any) => [
          log.actorEmail ?? '-',
          log.action,
          `${log.targetType}:${log.targetId ?? '-'}`,
          new Date(log.createdAt).toLocaleString(),
        ])}
      />
    </AdminShell>
  );
}
