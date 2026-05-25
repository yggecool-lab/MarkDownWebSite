'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '../../../../components/app-shell';
import { api } from '../../../../lib/api';
import { Card, CardContent } from '@md-learning/ui';

export default function StartExamPage() {
  const { paperId } = useParams<{ paperId: string }>();
  const router = useRouter();
  const [message, setMessage] = useState('正在创建考试记录...');

  useEffect(() => {
    api<any>(`/exam-papers/${paperId}/start`, { method: 'POST' })
      .then((attempt) => router.replace(`/exam-attempts/${attempt.id}`))
      .catch((error) => setMessage(error.message));
  }, [paperId, router]);

  return (
    <AppShell>
      <Card>
        <CardContent className="p-6">{message}</CardContent>
      </Card>
    </AppShell>
  );
}
