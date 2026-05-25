'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@md-learning/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          device: 'admin',
        }),
      },
    );
    const payload = await response.json();
    if (
      !response.ok ||
      !payload.data.user.roles.some((role: string) =>
        ['super_admin', 'admin', 'teacher', 'auditor'].includes(role),
      )
    ) {
      setError('管理员登录失败或权限不足');
      return;
    }
    localStorage.setItem('adminAccessToken', payload.data.accessToken);
    router.push('/admin/dashboard');
  }
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>管理员登录</CardTitle>
          <p className="text-sm text-slate-500">admin@example.com / Admin123456!</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input name="email" defaultValue="admin@example.com" />
            <Input name="password" type="password" defaultValue="Admin123456!" />
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button className="w-full">登录后台</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
