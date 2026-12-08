'use client';

import React from 'react';
import { BookOpen, ShieldAlert, Cpu, Scale } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Card } from '@/components/ui/primitives';

export default function MethodologyPage() {
  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-teal-500" />
            Algorithms, Assumptions & Responsible AI
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Transparent engineering documentation for every forecasting, FEFO
            expiry, redistribution, and procurement computation inside MediMesh.
          </p>
        </div>

        <Card className="p-5 space-y-2 border-amber-500/35 bg-amber-500/5">
          <div className="flex items-center gap-2 font-display font-semibold text-sm text-amber-700 dark:text-amber-300">
            <ShieldAlert className="w-4 h-4" />
            Simulated Data & Responsible-AI Notice
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            All facilities, stock balances, batch numbers, and 12-month daily
            consumption histories are 100% synthetic (generated via a
            deterministic Mulberry32 PRNG calibrated to Patna District public
            health tiers). No real patient data or physical dispatch operations
            exist. All transfer proposals and purchase requests are decision
            support only and require explicit human approval by an authorised
            officer.
          </p>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-display font-semibold text-sm">
              <Cpu className="w-4 h-4 text-teal-500" />
              1. Predictive Stockout Clock (Holt-Winters)
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We fit multiplicative Holt-Winters exponential smoothing with a
              7-day weekly clinic cycle (α=0.28, β=0.08, γ=0.18), blended with
              recent 7-day momentum. Residual standard error yields P10–P90
              confidence bands. Days-of-cover interpolates the exact depletion
              day and classifies risk into Critical (&lt;5d), High (&lt;10d),
              Watch (&lt;20d), and Safe.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-display font-semibold text-sm">
              <Cpu className="w-4 h-4 text-teal-500" />
              2. FEFO Expiry Wastage Prediction
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Batches are sorted by expiry date ascending (First-Expired,
              First-Out). Each batch is depleted sequentially against the
              cumulative forecasted demand up to its expiry date. Any remaining
              balance becomes expected-to-expire-unused units and ₹ wastage at
              risk, triggering Use First, Transfer Out, Prioritise Dispensing,
              Donate, or Return to Supplier actions.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-display font-semibold text-sm">
              <Scale className="w-4 h-4 text-teal-500" />
              3. Constrained Redistribution Matching
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Surplus donor batches are scored against urgent receivers using
              urgency relief (0–40), expiry-wastage relief (0–30), road
              distance/ETA (0–15), and donor safety cushion (0–15). Five hard
              constraints are strictly enforced: donor safety stock floor,
              transferred batch expiry outlasting receiver days of need,
              cold-chain vehicle assignment (2–8°C for Insulin, Oxytocin, TT),
              vehicle capacity, and max distance (110 km).
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center gap-2 font-display font-semibold text-sm">
              <Cpu className="w-4 h-4 text-teal-500" />
              4. Procurement Planning (ROP + EOQ)
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              For shortfalls remaining after redistribution and in-transit
              deliveries, MediMesh computes Reorder Point = lead-time demand +
              safety stock + 1.65σ lead-time variability buffer, paired with
              Economic Order Quantity (EOQ) and earliest order-by dates.
            </p>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
