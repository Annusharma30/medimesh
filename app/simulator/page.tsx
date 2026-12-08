'use client';

import React, { useMemo } from 'react';
import {
  Clock,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { MeshMap } from '@/components/MeshMap';
import { MeshHealthGauge } from '@/components/MeshHealthGauge';
import { Button, Card, RiskBadge } from '@/components/ui/primitives';
import { formatCountdown, formatInr } from '@/lib/utils';

export default function SimulatorPage() {
  const {
    dataset,
    mesh,
    baselineMesh,
    simParams,
    setSimParams,
    resetSimulation,
    darkMode,
  } = useMesh();

  const blocks = useMemo(
    () => Array.from(new Set(dataset.facilities.map((f) => f.block))),
    [dataset.facilities]
  );

  const facMap = useMemo(
    () => new Map(dataset.facilities.map((f) => [f.id, f])),
    [dataset.facilities]
  );
  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  const stockoutsNow = mesh.forecasts.filter((f) => f.daysOfCover < 5).length;
  const baselineStockouts = baselineMesh.forecasts.filter(
    (f) => f.daysOfCover < 5
  ).length;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
              <FlaskConical className="w-6 h-6 text-teal-500" />
              What-If Stress Lab & Time Machine
            </h1>
            <p className="text-sm text-muted-foreground">
              Perturb demand surges, supplier delays, facility outages, or scrub
              forward 0–30 days to compare the network with vs. without
              MediMesh transfers.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={resetSimulation}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Simulation
          </Button>
        </div>

        {/* Sliders & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-5 p-5 space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  District Demand Surge (%)
                </span>
                <span className="font-mono text-teal-600 dark:text-teal-400">
                  {simParams.demandSurgePct > 0
                    ? `+${simParams.demandSurgePct}%`
                    : `${simParams.demandSurgePct}%`}
                </span>
              </div>
              <input
                type="range"
                min={-20}
                max={100}
                step={5}
                value={simParams.demandSurgePct}
                onChange={(e) =>
                  setSimParams((p) => ({
                    ...p,
                    demandSurgePct: Number(e.target.value),
                  }))
                }
                className="w-full accent-teal-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span>Supplier Lead-Time Delay (Days)</span>
                <span className="font-mono text-amber-600 dark:text-amber-400">
                  +{simParams.supplierDelayDays} days
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={14}
                step={1}
                value={simParams.supplierDelayDays}
                onChange={(e) =>
                  setSimParams((p) => ({
                    ...p,
                    supplierDelayDays: Number(e.target.value),
                  }))
                }
                className="w-full accent-teal-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1">
                  Simulate Facility Outage
                </label>
                <select
                  value={simParams.outageFacilityId ?? ''}
                  onChange={(e) =>
                    setSimParams((p) => ({
                      ...p,
                      outageFacilityId: e.target.value || null,
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-input bg-background text-xs"
                >
                  <option value="">None (All Online)</option>
                  {dataset.facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">
                  Outbreak in Block (+45% demand)
                </label>
                <select
                  value={simParams.outbreakBlock ?? ''}
                  onChange={(e) =>
                    setSimParams((p) => ({
                      ...p,
                      outbreakBlock: e.target.value || null,
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-input bg-background text-xs"
                >
                  <option value="">None (Baseline)</option>
                  {blocks.map((blk) => (
                    <option key={blk} value={blk}>
                      {blk}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Time Machine Scrubber */}
            <div className="pt-3 border-t border-border space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-500" />
                  Time Machine (Scrub Forward)
                </span>
                <span className="font-mono text-sm text-sky-600 dark:text-sky-400">
                  Day +{simParams.timeMachineDays}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={1}
                value={simParams.timeMachineDays}
                onChange={(e) =>
                  setSimParams((p) => ({
                    ...p,
                    timeMachineDays: Number(e.target.value),
                  }))
                }
                className="w-full accent-sky-500"
              />
              <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/60 border border-border cursor-pointer text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <ShieldCheck className="w-4 h-4 text-teal-500" />
                  Apply MediMesh Transfer Recommendations
                </span>
                <input
                  type="checkbox"
                  checked={simParams.applyRecommendations}
                  onChange={(e) =>
                    setSimParams((p) => ({
                      ...p,
                      applyRecommendations: e.target.checked,
                    }))
                  }
                  className="accent-teal-600 w-4 h-4"
                />
              </label>
            </div>
          </Card>

          <div className="lg:col-span-7 space-y-4">
            {/* Before / After Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="p-4">
                <div className="text-xs text-muted-foreground">
                  Critical Pairs (&lt;5d)
                </div>
                <div className="font-mono text-2xl font-bold mt-1">
                  {stockoutsNow}{' '}
                  <span className="text-xs font-normal text-muted-foreground">
                    (Baseline: {baselineStockouts})
                  </span>
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-muted-foreground">
                  Shortages Prevented / Wastage Saved
                </div>
                <div className="font-mono text-xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                  {mesh.health.shortagesPrevented} ·{' '}
                  {formatInr(mesh.health.wastageAvoidedInr)}
                </div>
              </Card>
              <MeshHealthGauge health={mesh.health} />
            </div>

            <div className="h-[340px]">
              <MeshMap
                facilities={dataset.facilities}
                forecasts={mesh.forecasts}
                proposals={mesh.proposals}
                outageFacilityId={simParams.outageFacilityId}
                darkMode={darkMode}
              />
            </div>
          </div>
        </div>

        {/* Top 8 Impacted Stockout Clocks */}
        <Card className="p-4 space-y-3">
          <h2 className="font-display font-semibold text-sm">
            Simulated Facility Status at T+{simParams.timeMachineDays} Days (
            {simParams.applyRecommendations
              ? 'With MediMesh Transfers Applied'
              : 'Without Transfers Applied'}
            )
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[...mesh.forecasts]
              .sort((a, b) => a.daysOfCover - b.daysOfCover)
              .slice(0, 8)
              .map((fc) => {
                const fac = facMap.get(fc.facilityId);
                const med = medMap.get(fc.medicineId);
                return (
                  <div
                    key={`${fc.facilityId}-${fc.medicineId}`}
                    className="rounded-xl border border-border p-3 bg-muted/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {fac?.shortName}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {med?.name}
                      </div>
                      <div className="font-mono text-sm font-bold mt-1">
                        {formatCountdown(fc.daysOfCover)} ({fc.currentStock}u)
                      </div>
                    </div>
                    <RiskBadge risk={fc.riskLevel} />
                  </div>
                );
              })}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
