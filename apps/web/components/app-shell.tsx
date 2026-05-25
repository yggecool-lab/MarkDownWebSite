'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Medal,
  Settings,
  Trophy,
} from 'lucide-react';
import { Button } from '@md-learning/ui';
import { useAuthStore } from '../store/auth';

const nav = [
  { href: '/dashboard', label: '总览', icon: LayoutDashboard },
  { href: '/courses', label: '学习中心', icon: BookOpen },
  { href: '/exams', label: '在线考试', icon: ClipboardList },
  { href: '/wrong-questions', label: '错题本', icon: Trophy },
  { href: '/records', label: '学习记录', icon: Medal },
  { href: '/profile', label: '个人中心', icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 lg:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 font-bold text-white">
            MD
          </div>
          <div>
            <div className="font-semibold">MD培训课堂</div>
            <div className="text-xs text-slate-500">Markdown Learning</div>
          </div>
        </div>
        <nav className="space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${active ? 'bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-100' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'}`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Button
          variant="ghost"
          className="absolute bottom-4 left-4 right-4 justify-start"
          onClick={() => {
            logout();
            router.push('/login');
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          退出登录
        </Button>
      </aside>
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
      <nav className="fixed bottom-0 left-0 right-0 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-slate-950">
        {nav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 px-2 py-2 text-xs"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
