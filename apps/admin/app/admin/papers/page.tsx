'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function PapersPage() {
  const query = useQuery({ queryKey: ['admin-papers'], queryFn: () => api<any>('/admin/papers') });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">试卷管理</h1>
      <DataTable
        columns={['标题', '模式', '时长', '及格线', '题数']}
        rows={(query.data?.items ?? []).map((p: any) => [
          p.title,
          p.mode,
          `${p.durationMin} 分钟`,
          p.passScore,
          p.questions.length,
        ])}
      />
    </AdminShell>
  );
}
