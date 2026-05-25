'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardList,
  FileQuestion,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { Button } from '@md-learning/ui';

const nav = [
  ['/admin/dashboard', '管理首页', LayoutDashboard],
  ['/admin/users', '用户管理', Users],
  ['/admin/roles', '角色权限', Shield],
  ['/admin/courses', '课程管理', BookOpen],
  ['/admin/questions', '题库管理', FileQuestion],
  ['/admin/papers', '试卷管理', ClipboardList],
  ['/admin/exam-attempts', '考试记录', Activity],
  ['/admin/analytics', '学习分析', BarChart3],
  ['/admin/system-config', '系统配置', Settings],
  ['/admin/audit-logs', '审计日志', Shield],
  ['/admin/health', '系统健康', HeartPulse],
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 w-64 border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-6">
          <div className="text-lg font-bold tracking-normal">MD 管理后台</div>
          <div className="text-xs text-slate-500">Enterprise Admin</div>
        </div>
        <nav className="space-y-1">
          {nav.map(([href, label, Icon]) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${pathname.startsWith(href) ? 'bg-brand-50 text-brand-700 dark:bg-brand-700/20' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <Button
          variant="ghost"
          className="absolute bottom-4 left-4 right-4 justify-start"
          onClick={() => {
            localStorage.removeItem('adminAccessToken');
            router.push('/admin/login');
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          退出
        </Button>
      </aside>
      <main className="pl-64">
        <div className="mx-auto max-w-7xl px-6 py-6">{children}</div>
      </main>
    </div>
  );
}
