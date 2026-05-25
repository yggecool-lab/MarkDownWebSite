'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { AdminShell } from '../../../components/admin-shell';
import { DataTable } from '../../../components/data-table';
import { api } from '../../../lib/api';

export default function CoursesPage() {
  const query = useQuery({
    queryKey: ['admin-courses'],
    queryFn: () => api<any>('/admin/courses'),
  });
  return (
    <AdminShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">课程管理</h1>
      <DataTable
        columns={['标题', '状态', '章节数', '标签', '操作']}
        rows={(query.data?.items ?? []).map((course: any) => [
          course.title,
          course.status,
          course.chapters.length,
          course.tags.join(', '),
          <Link
            key={course.id}
            className="text-brand-700"
            href={`/admin/courses/${course.id}/chapters`}
          >
            章节
          </Link>,
        ])}
      />
    </AdminShell>
  );
}
