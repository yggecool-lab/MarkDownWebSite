'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';
import { api } from '../../lib/api';

export default function ProfilePage() {
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<any>('/auth/me') });
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">个人中心</h1>
      <Card>
        <CardHeader>
          <CardTitle>{me.data?.name ?? '学员'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-500">{me.data?.email}</p>
          <p>
            等级 Lv.{me.data?.level} · XP {me.data?.xp} · 积分 {me.data?.points}
          </p>
          <Button asChild variant="outline">
            <Link href="/settings/security">修改密码</Link>
          </Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
