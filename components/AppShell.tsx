'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRightLeft,
  BookOpen,
  Bot,
  CalendarClock,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  Sun,
  UserCheck,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useMesh } from './MeshContext';
import { AskMediMesh } from './AskMediMesh';
import { CommandPalette } from './CommandPalette';
import { Button } from './ui/primitives';
import { cn } from '@/lib/utils';
import { UserRole } from '@/types';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Command Center', icon: LayoutDashboard },
  { href: '/inventory', label: 'Inventory & Forecast', icon: Package },
  { href: '/expiry', label: 'Expiry Radar', icon: CalendarClock },
  { href: '/redistribution', label: 'Redistribution Hub', icon: ArrowRightLeft },
  { href: '/procurement', label: 'Procurement Planner', icon: ShoppingCart },
  { href: '/simulator', label: 'What-If & Time Machine', icon: FlaskConical },
  { href: '/audit', label: 'Audit & Reports', icon: ClipboardList },
  { href: '/methodology', label: 'Methodology', icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const {
    scenarioMode,
    switchScenario,
    role,
    setRole,
    darkMode,
    toggleDarkMode,
    setCommandOpen,
    setAskOpen,
    mesh,
    toasts,
    dismissToast,
    simParams,
  } = useMesh();

  const handleJudgeDemo = () => {
    const nextMode =
      scenarioMode === 'JUDGE_DEMO' ? 'PATNA_DISTRICT' : 'JUDGE_DEMO';
    switchScenario(nextMode);
    if (pathname === '/') {
      router.push('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      {/* Sidebar */}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card/95 backdrop-blur-md flex flex-col transition-transform lg:translate-x-0 lg:static',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-16 px-4 border-b border-border flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display font-bold text-base leading-none tracking-tight">
                MediMesh
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Patna Supply Mesh
              </div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  'flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all',
                  active
                    ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.href === '/redistribution' &&
                  mesh.health.openProposalsCount > 0 && (
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-teal-600 text-white">
                      {mesh.health.openProposalsCount}
                    </span>
                  )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2 text-[11px]">
          <div className="rounded-lg bg-muted/60 p-2.5 space-y-1">
            <div className="font-semibold text-foreground flex items-center justify-between">
              <span>Simulated Network</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <p className="text-muted-foreground leading-snug">
              100% synthetic data · Offline-ready · Decision support only.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 h-16 border-b border-border bg-card/85 backdrop-blur-md px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-muted"
            >
              <Menu className="w-5 h-5" />
            </button>

            <Button
              size="sm"
              variant={scenarioMode === 'JUDGE_DEMO' ? 'secondary' : 'primary'}
              onClick={handleJudgeDemo}
              className="shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {scenarioMode === 'JUDGE_DEMO'
                ? 'Exit Judge Demo (Back to Patna)'
                : 'Judge Demo Scenario'}
            </Button>

            {(simParams.demandSurgePct !== 0 ||
              simParams.supplierDelayDays > 0 ||
              simParams.outageFacilityId ||
              simParams.outbreakBlock ||
              simParams.timeMachineDays > 0) && (
              <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                What-If Active
                {simParams.timeMachineDays > 0 &&
                  ` · T+${simParams.timeMachineDays}d`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Command Palette trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-lg border border-border bg-background/60 hover:bg-muted text-xs text-muted-foreground"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick Jump</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-muted">
                Ctrl+K
              </kbd>
            </button>

            {/* Role Switcher */}
            <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border bg-background/70">
              <UserCheck className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <select
                aria-label="Active User Role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="DISTRICT_HEALTH_OFFICER" className="bg-card text-foreground">
                  District Health Officer
                </option>
                <option value="FACILITY_INCHARGE" className="bg-card text-foreground">
                  Facility In-charge
                </option>
                <option value="PHARMACIST" className="bg-card text-foreground">
                  Pharmacist (View Only)
                </option>
              </select>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setAskOpen(true)}
            >
              <Bot className="w-3.5 h-3.5 text-teal-500" />
              <span className="hidden md:inline">Ask MediMesh</span>
            </Button>

            <button
              type="button"
              aria-label="Toggle Dark or Light Theme"
              onClick={toggleDarkMode}
              className="p-2 rounded-lg border border-border hover:bg-muted transition-colors"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
          </div>
        </header>

        {/* Judge Demo Pin Banner when active */}
        {scenarioMode === 'JUDGE_DEMO' && (
          <div className="no-print bg-teal-500/12 border-b border-teal-500/30 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-500 shrink-0" />
              <span>
                <strong>Judge Demo Scenario Active:</strong> Stock Matrix —{' '}
                <code className="font-mono">Fac A (X=5, Y=80, Z=20)</code> ·{' '}
                <code className="font-mono">Fac B (X=100, Y=10, Z=15)</code> ·{' '}
                <code className="font-mono">Fac C (X=20, Y=15, Z=120)</code>
              </span>
            </div>
            <Link
              href="/redistribution"
              className="font-semibold text-teal-700 dark:text-teal-300 underline"
            >
              Review B → A Transfer Proposal →
            </Link>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Live Toast Alerts Feed */}
      <div className="no-print fixed bottom-4 right-4 z-40 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto glass-card rounded-xl p-3 shadow-lg border flex items-start gap-2.5 text-xs',
              t.severity === 'CRITICAL'
                ? 'border-red-500/45 bg-red-950/85 text-red-50'
                : t.severity === 'HIGH'
                  ? 'border-amber-500/40'
                  : 'border-teal-500/35'
            )}
          >
            <AlertTriangle
              className={cn('w-4 h-4 shrink-0 mt-0.5', {
                'text-red-400': t.severity === 'CRITICAL',
                'text-amber-500': t.severity === 'HIGH',
                'text-teal-500': t.severity === 'INFO',
              })}
            />
            <div className="flex-1 min-w-0">
              <div className="font-semibold">{t.title}</div>
              <div className="opacity-85 mt-0.5">{t.message}</div>
            </div>
            <button
              type="button"
              aria-label="Dismiss alert"
              onClick={() => dismissToast(t.id)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <CommandPalette />
      <AskMediMesh />
    </div>
  );
}
