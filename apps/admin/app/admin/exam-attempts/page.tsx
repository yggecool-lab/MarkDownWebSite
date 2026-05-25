'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function AttemptsPage() {
  const query = useQuery({
    queryKey: ['admin-attempts'],
    queryFn: () => api<any[]>('/admin/exam-attempts'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">考试记录管理</h1>
      <DataTable
        columns={['学员', '试卷', '状态', '分数', '提交时间']}
        rows={(query.data ?? []).map((a: any) => [
          a.user.email,
          a.paper.title,
          a.status,
          a.score,
          a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '-',
        ])}
      />
    </AdminShell>
  );
}
