'use client';

import React, { useMemo, useState } from 'react';
import { CalendarClock, IndianRupee, PackageX } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { Card, RiskBadge } from '@/components/ui/primitives';
import { cn, formatInr } from '@/lib/utils';

const ACTION_COLORS: Record<string, string> = {
  TRANSFER_OUT: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
  RETURN_TO_SUPPLIER: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  DONATE: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
  PRIORITISE_DISPENSING: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  USE_FIRST: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

export default function ExpiryPage() {
  const { dataset, mesh } = useMesh();
  const [onlyAtRisk, setOnlyAtRisk] = useState(true);

  const facMap = useMemo(
    () => new Map(dataset.facilities.map((f) => [f.id, f])),
    [dataset.facilities]
  );
  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  const sortedItems = useMemo(() => {
    return [...mesh.expiryItems]
      .filter((e) => (onlyAtRisk ? e.expectedToExpireUnused > 0 || e.daysToExpiry <= 35 : true))
      .sort((a, b) => b.wastageValueInr - a.wastageValueInr || a.daysToExpiry - b.daysToExpiry);
  }, [mesh.expiryItems, onlyAtRisk]);

  const totalUnitsAtRisk = mesh.expiryItems.reduce(
    (s, e) => s + e.expectedToExpireUnused,
    0
  );
  const totalValueAtRisk = mesh.expiryItems.reduce(
    (s, e) => s + e.wastageValueInr,
    0
  );

  // Heat-calendar horizon buckets
  const buckets = [
    { label: '0–15 Days', min: -999, max: 15 },
    { label: '16–30 Days', min: 16, max: 30 },
    { label: '31–60 Days', min: 31, max: 60 },
    { label: '61–90 Days', min: 61, max: 90 },
  ].map((b) => {
    const items = mesh.expiryItems.filter(
      (e) => e.daysToExpiry >= b.min && e.daysToExpiry <= b.max
    );
    const units = items.reduce((s, e) => s + e.expectedToExpireUnused, 0);
    const val = items.reduce((s, e) => s + e.wastageValueInr, 0);
    return { ...b, count: items.length, units, val };
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Medicine Expiry Intelligence (FEFO Radar)
            </h1>
            <p className="text-sm text-muted-foreground">
              Predicts expected-to-expire-unused stock by depleting batches in
              First-Expired, First-Out order against forecasted demand.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer bg-card px-3 py-2 rounded-lg border border-border">
            <input
              type="checkbox"
              checked={onlyAtRisk}
              onChange={(e) => setOnlyAtRisk(e.target.checked)}
              className="accent-teal-600"
            />
            Show only wastage-at-risk &le;35d batches
          </label>
        </div>

        {/* Summary KPIs + Heat Calendar Buckets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Units Expected to Expire Unused</span>
              <PackageX className="w-4 h-4 text-amber-500" />
            </div>
            <div className="font-mono text-2xl font-bold mt-2 text-amber-600 dark:text-amber-400">
              {totalUnitsAtRisk} units
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Gross Wastage at Risk</span>
              <IndianRupee className="w-4 h-4 text-red-500" />
            </div>
            <div className="font-mono text-2xl font-bold mt-2 text-red-600 dark:text-red-400">
              {formatInr(totalValueAtRisk)}
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Rescued by Mesh Transfers</span>
              <CalendarClock className="w-4 h-4 text-teal-500" />
            </div>
            <div className="font-mono text-2xl font-bold mt-2 text-teal-600 dark:text-teal-400">
              {formatInr(mesh.health.wastageAvoidedInr)}
            </div>
          </Card>
        </div>

        {/* Expiry Heat-Calendar Timeline */}
        <Card className="p-4 space-y-3">
          <h2 className="font-display font-semibold text-sm">
            Expiry Heat-Calendar Timeline
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {buckets.map((bk, idx) => (
              <div
                key={bk.label}
                className={cn(
                  'rounded-xl p-3.5 border',
                  bk.val > 0 && idx <= 1
                    ? 'bg-red-500/10 border-red-500/30'
                    : bk.val > 0
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'bg-muted/50 border-border'
                )}
              >
                <div className="text-xs font-semibold">{bk.label}</div>
                <div className="font-mono text-xl font-bold mt-1">
                  {formatInr(bk.val)}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {bk.units} unused units across {bk.count} batches
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Batch Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Batch</th>
                  <th className="text-left px-4 py-3 font-semibold">Facility</th>
                  <th className="text-left px-4 py-3 font-semibold">Medicine</th>
                  <th className="text-right px-4 py-3 font-semibold">On Hand</th>
                  <th className="text-right px-4 py-3 font-semibold">Expiry</th>
                  <th className="text-right px-4 py-3 font-semibold">Unused Est.</th>
                  <th className="text-right px-4 py-3 font-semibold">Wastage ₹</th>
                  <th className="text-center px-4 py-3 font-semibold">Severity</th>
                  <th className="text-left px-4 py-3 font-semibold">Recommended Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {sortedItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      No batches at immediate expiry risk.
                    </td>
                  </tr>
                ) : (
                  sortedItems.map((item) => {
                    const fac = facMap.get(item.facilityId);
                    const med = medMap.get(item.medicineId);
                    return (
                      <tr key={item.batchId} className="hover:bg-muted/40">
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold">
                          {item.batchNo}
                          <span className="ml-1.5 text-[10px] text-muted-foreground">
                            (FEFO #{item.fefoRank})
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium">
                          {fac?.shortName ?? item.facilityId}
                        </td>
                        <td className="px-4 py-2.5">
                          {med?.name ?? item.medicineId}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {item.currentQty}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs">
                          {item.expiryDate} ({item.daysToExpiry}d)
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                          {item.expectedToExpireUnused}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold">
                          {formatInr(item.wastageValueInr)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <RiskBadge risk={item.severity} />
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={cn(
                              'inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border',
                              ACTION_COLORS[item.recommendedAction]
                            )}
                          >
                            {item.recommendedAction.replace(/_/g, ' ')}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
