'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function SystemConfigPage() {
  const query = useQuery({
    queryKey: ['admin-config'],
    queryFn: () => api<any[]>('/admin/system-config'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">系统配置</h1>
      <DataTable
        columns={['Key', '分类', '公开', '值']}
        rows={(query.data ?? []).map((item: any) => [
          item.key,
          item.category,
          item.public ? '是' : '否',
          JSON.stringify(item.value),
        ])}
      />
    </AdminShell>
  );
}
