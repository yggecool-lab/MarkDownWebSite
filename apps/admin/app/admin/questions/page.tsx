'use client';

import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function QuestionsPage() {
  const query = useQuery({
    queryKey: ['admin-questions'],
    queryFn: () => api<any>('/admin/questions'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">题库管理</h1>
      <DataTable
        columns={['题干', '题型', '难度', '章节']}
        rows={(query.data?.items ?? []).map((q: any) => [
          q.stem,
          q.type,
          q.difficulty,
          q.chapter?.title ?? '-',
        ])}
      />
    </AdminShell>
  );
}
