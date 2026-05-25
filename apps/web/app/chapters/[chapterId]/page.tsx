'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import rehypeHighlight from 'rehype-highlight';
import { Bookmark, CheckCircle2, PencilLine } from 'lucide-react';
import { Button, Card, CardContent } from '@md-learning/ui';
import { AppShell } from '../../../components/app-shell';
import { api } from '../../../lib/api';
import { ErrorState, LoadingState } from '../../../components/status';

export default function ChapterPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: () => api<any>(`/chapters/${chapterId}`),
  });
  const complete = useMutation({
    mutationFn: () =>
      api(`/chapters/${chapterId}/progress`, {
        method: 'POST',
        body: JSON.stringify({ completed: true, durationSeconds: 300 }),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['chapter', chapterId] }),
  });
  const favorite = useMutation({
    mutationFn: () => api(`/chapters/${chapterId}/favorite`, { method: 'POST' }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['chapter', chapterId] }),
  });
  return (
    <AppShell>
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState error={query.error} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <Card>
            <CardContent className="p-6">
              <ReactMarkdown
                className="markdown-body"
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeSanitize, rehypeHighlight]}
              >
                {query.data.markdown}
              </ReactMarkdown>
            </CardContent>
          </Card>
          <aside className="space-y-3">
            <Button className="w-full justify-start" onClick={() => complete.mutate()}>
              <CheckCircle2 className="mr-2 h-4 w-4" /> 标记完成
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => favorite.mutate()}
            >
              <Bookmark className="mr-2 h-4 w-4" /> {query.data.favorite ? '取消收藏' : '收藏章节'}
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href={`/practice/${chapterId}`}>
                <PencilLine className="mr-2 h-4 w-4" /> 即时练习
              </Link>
            </Button>
            <div className="rounded-lg border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800">
              上次位置：{query.data.progress?.[0]?.lastPosition ?? 0}
            </div>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
