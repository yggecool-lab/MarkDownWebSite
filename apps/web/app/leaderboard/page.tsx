'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@md-learning/ui';
import { AppShell } from '../../components/app-shell';

const rows = [
  ['示范学员', 1200, '总榜'],
  ['课程达人', 980, '周榜'],
  ['文档能手', 860, '课程榜'],
];

export default function LeaderboardPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-2xl font-bold tracking-normal">排行榜</h1>
      <Card>
        <CardHeader>
          <CardTitle>学习积分榜</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {rows.map((row, index) => (
            <div
              key={row[0]}
              className="flex items-center justify-between rounded-md bg-slate-50 p-3 dark:bg-slate-900"
            >
              <span>
                #{index + 1} {row[0]} · {row[2]}
              </span>
              <strong>{row[1]} XP</strong>
            </div>
          ))}
        </CardContent>
      </Card>
    </AppShell>
  );
}
