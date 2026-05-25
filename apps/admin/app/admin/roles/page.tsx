'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function RolesPage() {
  const query = useQuery({ queryKey: ['admin-roles'], queryFn: () => api<any[]>('/admin/roles') });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">角色权限</h1>
      <DataTable
        columns={['代码', '名称', '权限点']}
        rows={(query.data ?? []).map((role: any) => [
          role.code,
          role.name,
          role.permissions.map((p: any) => p.permission.code).join(', ') || '-',
        ])}
      />
    </AdminShell>
  );
}
