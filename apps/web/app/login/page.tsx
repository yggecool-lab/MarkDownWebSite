'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@md-learning/ui';
import { useAuthStore } from '../../store/auth';

export default function LoginPage() {
  const router = useRouter();
  const setTokens = useAuthStore((state) => state.setTokens);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/auth/login`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          device: 'web',
        }),
      },
    );
    const payload = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(payload?.error?.message ?? '登录失败');
      return;
    }
    setTokens({ accessToken: payload.data.accessToken, refreshToken: payload.data.refreshToken });
    router.push('/dashboard');
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>登录 MD培训课堂</CardTitle>
          <p className="text-sm text-slate-500">学生账号 student@example.com / Student123456!</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input
              name="email"
              type="email"
              defaultValue="student@example.com"
              placeholder="邮箱"
              required
            />
            <Input
              name="password"
              type="password"
              defaultValue="Student123456!"
              placeholder="密码"
              required
            />
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <Button className="w-full" disabled={loading}>
              {loading ? '登录中...' : '登录'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
