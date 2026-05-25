'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function UsersPage() {
  const query = useQuery({ queryKey: ['admin-users'], queryFn: () => api<any>('/admin/users') });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">用户管理</h1>
      <DataTable
        columns={['邮箱', '姓名', '状态', '角色', '创建时间']}
        rows={(query.data?.items ?? []).map((user: any) => [
          user.email,
          user.name,
          user.status,
          user.roles.map((r: any) => r.role.code).join(', '),
          new Date(user.createdAt).toLocaleString(),
        ])}
      />
    </AdminShell>
  );
}
