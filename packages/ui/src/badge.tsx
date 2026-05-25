import * as React from 'react';
import { cn } from './lib';

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 dark:bg-brand-700/20 dark:text-brand-100',
        className,
      )}
      {...props}
    />
  );
}
