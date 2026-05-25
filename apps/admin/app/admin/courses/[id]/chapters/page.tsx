'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../../../components/admin-shell';
import { DataTable } from '../../../../../components/data-table';
import { api } from '../../../../../lib/api';

export default function CourseChaptersPage() {
  const { id } = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ['admin-course-chapters', id],
    queryFn: () => api<any[]>(`/admin/courses/${id}/chapters`),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">章节管理</h1>
      <DataTable
        columns={['排序', '标题', '状态', '更新时间']}
        rows={(query.data ?? []).map((chapter: any) => [
          chapter.order,
          chapter.title,
          chapter.status,
          new Date(chapter.updatedAt).toLocaleString(),
        ])}
      />
    </AdminShell>
  );
}
