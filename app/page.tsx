'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  Clock,
  CalendarClock,
  Sparkles,
  ShieldCheck,
  Moon,
  Sun,
} from 'lucide-react';
import { useMesh } from '@/components/MeshContext';
import { Button } from '@/components/ui/primitives';

const STEPS = [
  {
    step: '01',
    title: 'Predict Stockout Clocks',
    desc: 'Holt-Winters seasonal forecasting turns 12 months of clinic dispensing into live countdown clocks with P10–P90 bands.',
    icon: Clock,
  },
  {
    step: '02',
    title: 'Spot Expiry Wastage (FEFO)',
    desc: 'Batch-level FEFO depletion flags units expected to expire unused and values wastage at risk in ₹.',
    icon: CalendarClock,
  },
  {
    step: '03',
    title: 'Optimize Mesh Transfers',
    desc: 'Matches surplus donors to critical clinics while guarding safety stock, expiry outlast, cold-chain vans & distance.',
    icon: ArrowRightLeft,
  },
  {
    step: '04',
    title: 'Human-in-the-Loop Approval',
    desc: 'Authorised officers inspect AI "Why?" drivers, adjust quantities with live constraint checks, and sign off with audit trail.',
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { switchScenario, darkMode, toggleDarkMode } = useMesh();

  const launchPatna = () => {
    switchScenario('PATNA_DISTRICT');
    router.push('/dashboard');
  };

  const launchJudgeDemo = () => {
    switchScenario('JUDGE_DEMO');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-background text-foreground flex flex-col">
      {/* Animated SVG Mesh Network Background */}
      <div className="pointer-events-none absolute inset-0 opacity-30 dark:opacity-40">
        <svg className="w-full h-full" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="meshGlow" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="700" fill="url(#meshGlow)" />
          <g stroke="#14B8A6" strokeWidth="1.5" strokeOpacity="0.45" strokeDasharray="8 8" className="mesh-flow-line">
            <line x1="220" y1="180" x2="540" y2="260" />
            <line x1="540" y1="260" x2="880" y2="170" />
            <line x1="540" y1="260" x2="720" y2="470" />
            <line x1="220" y1="180" x2="360" y2="490" />
            <line x1="360" y1="490" x2="720" y2="470" />
            <line x1="880" y1="170" x2="1010" y2="410" />
            <line x1="720" y1="470" x2="1010" y2="410" />
          </g>
          {[
            { cx: 220, cy: 180, r: 9, c: '#EF4444' },
            { cx: 540, cy: 260, r: 14, c: '#14B8A6' },
            { cx: 880, cy: 170, r: 10, c: '#F59E0B' },
            { cx: 360, cy: 490, r: 8, c: '#14B8A6' },
            { cx: 720, cy: 470, r: 11, c: '#2DD4BF' },
            { cx: 1010, cy: 410, r: 9, c: '#EF4444' },
          ].map((node, i) => (
            <circle key={i} cx={node.cx} cy={node.cy} r={node.r} fill={node.c} fillOpacity="0.75" />
          ))}
        </svg>
      </div>

      {/* Header */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-md">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-lg leading-none">
              MediMesh
            </div>
            <div className="text-[11px] text-muted-foreground">
              Medicine Supply Intelligence Network
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/methodology"
            className="text-sm text-muted-foreground hover:text-foreground hidden sm:inline"
          >
            Methodology
          </Link>
          <button
            type="button"
            aria-label="Toggle Dark or Light Mode"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-border bg-card/60 hover:bg-muted"
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>
          <Button size="sm" onClick={launchPatna}>
            Open Command Center
          </Button>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-12 md:py-20 flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="max-w-3xl space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
            <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            Patna District Health System Simulation · 11 Nodes · 12 Essential Medicines
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08]">
            Don&apos;t wait for the stockout.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-emerald-400">
              Predict it. Redistribute it.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
            MediMesh treats district hospitals, CHCs, and PHCs as a living supply
            mesh. Every facility-medicine pair gets a live Stockout Clock, FEFO
            expiry radar, and one-click constraint-verified Transfer Proposals.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button size="lg" onClick={launchPatna}>
              Launch Demo (Patna District)
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={launchJudgeDemo}>
              <Sparkles className="w-4 h-4 text-teal-500" />
              Load Judge Demo Scenario (A/B/C)
            </Button>
          </div>
        </motion.div>

        {/* 4-step strip */}
        <section className="mt-16 md:mt-20">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            How MediMesh Works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.step}
                  className="glass-card rounded-xl p-5 space-y-2.5 hover:border-teal-500/40 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-300 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {s.step}
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-base">
                    {s.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border/60 py-4 px-6 text-center text-xs text-muted-foreground">
        MediMesh Simulation · Synthetic Patna District Data · No real patient
        records or physical dispatch operations.
      </footer>
    </div>
  );
}
