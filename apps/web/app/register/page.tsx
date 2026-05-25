'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@md-learning/ui';

export default function RegisterPage() {
  const [message, setMessage] = useState('');

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/auth/register`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          name: form.get('name'),
          password: form.get('password'),
        }),
      },
    );
    setMessage(response.ok ? '注册成功，请返回登录。' : '注册失败，请检查输入。');
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>创建学员账号</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input name="name" placeholder="姓名" required />
            <Input name="email" type="email" placeholder="邮箱" required />
            <Input
              name="password"
              type="password"
              placeholder="至少 8 位密码"
              required
              minLength={8}
            />
            <Button className="w-full">注册</Button>
            {message ? <p className="text-sm text-slate-600">{message}</p> : null}
            <Link href="/login" className="block text-center text-sm text-brand-700">
              返回登录
            </Link>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
