'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  ArrowRightLeft,
  CalendarClock,
  IndianRupee,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { MeshHealthGauge } from '@/components/MeshHealthGauge';
import { MeshMap } from '@/components/MeshMap';
import { StockoutClockCard } from '@/components/StockoutClockCard';
import { ExplainPanel } from '@/components/ExplainPanel';
import { TransferProposalCard } from '@/components/TransferProposalCard';
import { Button, Card } from '@/components/ui/primitives';
import { formatInr, cn } from '@/lib/utils';
import { RiskLevel } from '@/types';

export default function DashboardPage() {
  const {
    dataset,
    mesh,
    darkMode,
    selectedFacilityId,
    setSelectedFacilityId,
    selectedMedicineId,
    setSelectedMedicineId,
    selectedProposalId,
    setSelectedProposalId,
    simParams,
  } = useMesh();

  const [riskFilter, setRiskFilter] = useState<RiskLevel | 'ALL'>('ALL');
  const [whyOpen, setWhyOpen] = useState(false);

  const facMap = useMemo(
    () => new Map(dataset.facilities.map((f) => [f.id, f])),
    [dataset.facilities]
  );
  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  const sortedClocks = useMemo(() => {
    return [...mesh.forecasts]
      .filter((fc) => {
        const fac = facMap.get(fc.facilityId);
        if (fac?.type === 'WAREHOUSE' && fc.riskLevel === 'SAFE') return false;
        if (riskFilter !== 'ALL' && fc.riskLevel !== riskFilter) return false;
        return true;
      })
      .sort((a, b) => a.daysOfCover - b.daysOfCover)
      .slice(0, 12);
  }, [facMap, mesh.forecasts, riskFilter]);

  const activeProposal = useMemo(() => {
    if (!selectedProposalId) return null;
    return mesh.proposals.find((p) => p.id === selectedProposalId) ?? null;
  }, [mesh.proposals, selectedProposalId]);

  const inspectedForecast =
    mesh.forecasts.find(
      (f) =>
        f.facilityId === selectedFacilityId &&
        f.medicineId === selectedMedicineId
    ) ?? sortedClocks[0];

  const inspectedFacility = inspectedForecast
    ? facMap.get(inspectedForecast.facilityId)
    : undefined;
  const inspectedMedicine = inspectedForecast
    ? medMap.get(inspectedForecast.medicineId)
    : undefined;
  const inspectedProposal = inspectedForecast
    ? mesh.proposals.find(
        (p) =>
          p.receiverFacilityId === inspectedForecast.facilityId &&
          p.medicineId === inspectedForecast.medicineId &&
          p.status !== 'REJECTED'
      )
    : undefined;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Command Center
            </h1>
            <p className="text-sm text-muted-foreground">
              {dataset.mode === 'JUDGE_DEMO'
                ? 'Judge Demo Scenario (Facilities A, B, C × Medicines X, Y, Z)'
                : 'Patna District Health Supply Mesh — Live Stockout Clocks & Transfer Routes'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/simulator">
              <Button variant="outline" size="sm">
                Open What-If Lab
              </Button>
            </Link>
            <Link href="/redistribution">
              <Button size="sm">
                Review All Proposals ({mesh.proposals.length})
              </Button>
            </Link>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Critical & High Alerts</span>
              <AlertOctagon className="w-4 h-4 text-red-500" />
            </div>
            <div className="mt-2">
              <div className="font-mono text-2xl font-bold text-red-600 dark:text-red-400">
                {mesh.health.criticalCount}{' '}
                <span className="text-sm font-normal text-amber-500">
                  + {mesh.health.highCount} high
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Pairs under 10 days of cover
              </div>
            </div>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Surplus Stock Value</span>
              <IndianRupee className="w-4 h-4 text-teal-500" />
            </div>
            <div className="mt-2">
              <div className="font-mono text-2xl font-bold">
                {formatInr(mesh.health.surplusValueInr)}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Available above reorder point
              </div>
            </div>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Wastage at Risk</span>
              <CalendarClock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2">
              <div className="font-mono text-2xl font-bold text-amber-600 dark:text-amber-400">
                {formatInr(mesh.health.wastageAtRiskInr)}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Expected unused before expiry
              </div>
            </div>
          </Card>

          <Card className="p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Open Proposals</span>
              <ArrowRightLeft className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2">
              <div className="font-mono text-2xl font-bold text-teal-600 dark:text-teal-400">
                {mesh.health.openProposalsCount}
              </div>
              <div className="text-[11px] text-muted-foreground mt-0.5">
                Awaiting officer approval
              </div>
            </div>
          </Card>

          <MeshHealthGauge health={mesh.health} />
        </div>

        {/* Map + Selected Proposal / Why Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-[430px]">
            <MeshMap
              facilities={dataset.facilities}
              forecasts={mesh.forecasts}
              proposals={mesh.proposals}
              selectedFacilityId={selectedFacilityId}
              selectedProposalId={selectedProposalId}
              outageFacilityId={simParams.outageFacilityId}
              darkMode={darkMode}
              onSelectFacility={(id) => setSelectedFacilityId(id)}
              onSelectProposal={(id) => {
                setSelectedProposalId(id);
                setWhyOpen(false);
              }}
            />
          </div>

          <div className="lg:col-span-5">
            {activeProposal ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Selected Transfer Route
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedProposalId(null)}
                    className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Close
                  </button>
                </div>
                <TransferProposalCard proposal={activeProposal} />
              </div>
            ) : whyOpen && inspectedForecast && inspectedFacility && inspectedMedicine ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Explainability Inspector
                  </span>
                  <button
                    type="button"
                    onClick={() => setWhyOpen(false)}
                    className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Close
                  </button>
                </div>
                <ExplainPanel
                  forecast={inspectedForecast}
                  facility={inspectedFacility}
                  medicine={inspectedMedicine}
                  matchingProposal={inspectedProposal}
                />
              </div>
            ) : mesh.proposals[0] ? (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                  Top Priority Transfer Proposal (Click any map route)
                </span>
                <TransferProposalCard proposal={mesh.proposals[0]} />
              </div>
            ) : (
              <Card className="p-6 h-full flex items-center justify-center text-sm text-muted-foreground">
                No transfer proposals needed under current parameters.
              </Card>
            )}
          </div>
        </div>

        {/* Hero Stockout Clock Grid */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">
                Live Stockout Clocks
              </h2>
              <p className="text-xs text-muted-foreground">
                Sorted by urgency · Click &ldquo;Why?&rdquo; for AI feature drivers or
                click the fix badge to inspect transfer
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', 'CRITICAL', 'HIGH', 'WATCH', 'SAFE'] as const).map(
                (lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setRiskFilter(lvl)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                      riskFilter === lvl
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-card border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {lvl}
                  </button>
                )
              )}
            </div>
          </div>

          {sortedClocks.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              No facility/medicine pairs match the selected filter.
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedClocks.map((fc) => {
                const fac = facMap.get(fc.facilityId);
                const med = medMap.get(fc.medicineId);
                if (!fac || !med) return null;
                const matching = mesh.proposals.find(
                  (p) =>
                    p.receiverFacilityId === fc.facilityId &&
                    p.medicineId === fc.medicineId &&
                    p.status !== 'REJECTED'
                );
                return (
                  <StockoutClockCard
                    key={`${fc.facilityId}-${fc.medicineId}`}
                    forecast={fc}
                    facility={fac}
                    medicine={med}
                    matchingProposal={matching}
                    onInspectWhy={() => {
                      setSelectedFacilityId(fc.facilityId);
                      setSelectedMedicineId(fc.medicineId);
                      setSelectedProposalId(null);
                      setWhyOpen(true);
                    }}
                    onSelectProposal={(id) => {
                      setSelectedProposalId(id);
                    }}
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
