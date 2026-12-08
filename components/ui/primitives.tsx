'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { RiskLevel, TransferStatus } from '@/types';

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'glass-card rounded-xl shadow-sm transition-colors',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary:
      'bg-teal-600 hover:bg-teal-700 text-white shadow-sm dark:bg-teal-500 dark:hover:bg-teal-400 dark:text-slate-950',
    secondary:
      'bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900',
    outline:
      'border border-border bg-card/70 hover:bg-muted text-foreground',
    ghost: 'hover:bg-muted text-foreground',
    danger:
      'bg-red-600 hover:bg-red-700 text-white shadow-sm',
  };
  const sizes = {
    sm: 'h-8 px-3 text-xs rounded-lg',
    md: 'h-9 px-4 text-sm rounded-lg',
    lg: 'h-11 px-6 text-sm rounded-xl',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const styles: Record<RiskLevel, string> = {
    CRITICAL:
      'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
    HIGH: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
    WATCH:
      'bg-yellow-500/15 text-yellow-800 dark:text-yellow-300 border-yellow-500/30',
    SAFE: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border tracking-wide uppercase',
        styles[risk]
      )}
    >
      <span
        className={cn('w-1.5 h-1.5 rounded-full', {
          'bg-red-500 animate-pulse': risk === 'CRITICAL',
          'bg-amber-500': risk === 'HIGH',
          'bg-yellow-500': risk === 'WATCH',
          'bg-emerald-500': risk === 'SAFE',
        })}
      />
      {risk}
    </span>
  );
}

export function StatusBadge({ status }: { status: TransferStatus }) {
  const styles: Record<TransferStatus, string> = {
    PROPOSED:
      'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/30',
    APPROVED:
      'bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/30',
    DISPATCHED:
      'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/30',
    RECEIVED:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    REJECTED:
      'bg-red-500/15 text-red-800 dark:text-red-300 border-red-500/30',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border uppercase tracking-wide',
        styles[status]
      )}
    >
      {status}
    </span>
  );
}
