'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles, Users } from 'lucide-react';
import { MeshHealthMetrics } from '@/types';
import { formatInr } from '@/lib/utils';
import { Card } from './ui/primitives';

export function MeshHealthGauge({ health }: { health: MeshHealthMetrics }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (health.score / 100) * circumference;

  const strokeColor =
    health.score >= 80
      ? '#14B8A6'
      : health.score >= 60
        ? '#F59E0B'
        : '#EF4444';

  return (
    <Card className="p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-24 h-24 shrink-0">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r={radius}
              stroke="currentColor"
              className="text-muted/60"
              strokeWidth="9"
              fill="none"
            />
            <motion.circle
              cx="50"
              cy="50"
              r={radius}
              stroke={strokeColor}
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-bold leading-none">
              {health.score}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">
              Mesh Score
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-500" />
              Shortages prevented
            </span>
            <span className="font-mono font-semibold text-teal-600 dark:text-teal-400">
              {health.shortagesPrevented}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
              Wastage avoided
            </span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {formatInr(health.wastageAvoidedInr)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-500" />
              Patients protected
            </span>
            <span className="font-mono font-semibold">
              ~{health.patientsProtectedEst}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
