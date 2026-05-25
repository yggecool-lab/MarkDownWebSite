'use client';

import { FormEvent, useState } from 'react';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@md-learning/ui';
import { AppShell } from '../../../components/app-shell';
import { api } from '../../../lib/api';

export default function SecurityPage() {
  const [message, setMessage] = useState('');
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        oldPassword: form.get('oldPassword'),
        newPassword: form.get('newPassword'),
      }),
    });
    setMessage('密码已修改，请重新登录。');
  }
  return (
    <AppShell>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>安全设置</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input name="oldPassword" type="password" placeholder="旧密码" required />
            <Input name="newPassword" type="password" placeholder="新密码" required minLength={8} />
            <Button>修改密码</Button>
            {message ? <p className="text-sm text-brand-700">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
