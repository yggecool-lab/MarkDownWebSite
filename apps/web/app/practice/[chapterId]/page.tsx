'use client';

import { useParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../../components/app-shell';
import { api } from '../../../lib/api';

export default function PracticePage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const chapter = useQuery({
    queryKey: ['chapter', chapterId],
    queryFn: () => api<any>(`/chapters/${chapterId}`),
  });
  const [content, setContent] = useState('## 我的练习\n\n- 学习目标\n- 实践记录\n');
  const submit = useMutation({
    mutationFn: (isDraft: boolean) =>
      api('/practice/submissions', {
        method: 'POST',
        body: JSON.stringify({ chapterId, content, preview: content, isDraft }),
      }),
  });
  return (
    <AppShell>
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-normal">即时练习</h1>
        <p className="text-sm text-slate-500">{chapter.data?.practicePrompt}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Markdown 编辑器</CardTitle>
          </CardHeader>
          <CardContent>
            <textarea
              className="h-[520px] w-full resize-none rounded-md border border-slate-300 bg-white p-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
              value={content}
              onChange={(event) => setContent(event.target.value)}
            />
            <div className="mt-3 flex gap-2">
              <Button variant="outline" onClick={() => submit.mutate(true)}>
                保存草稿
              </Button>
              <Button onClick={() => submit.mutate(false)}>提交练习</Button>
            </div>
            {submit.isSuccess ? <p className="mt-2 text-sm text-brand-700">已保存</p> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>实时预览</CardTitle>
          </CardHeader>
          <CardContent>
            <ReactMarkdown
              className="markdown-body"
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeSanitize]}
            >
              {content}
            </ReactMarkdown>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
