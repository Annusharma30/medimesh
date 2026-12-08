'use client';

import React, { useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { MeshMap } from '@/components/MeshMap';
import { TransferProposalCard } from '@/components/TransferProposalCard';
import { Card, StatusBadge } from '@/components/ui/primitives';
import { cn, formatInr } from '@/lib/utils';
import { TransferStatus } from '@/types';

export default function RedistributionPage() {
  const {
    dataset,
    mesh,
    darkMode,
    selectedProposalId,
    setSelectedProposalId,
    simParams,
  } = useMesh();

  const [statusFilter, setStatusFilter] = useState<TransferStatus | 'ALL'>('ALL');

  const facMap = useMemo(
    () => new Map(dataset.facilities.map((f) => [f.id, f])),
    [dataset.facilities]
  );
  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  const filtered = useMemo(
    () =>
      mesh.proposals.filter(
        (p) => statusFilter === 'ALL' || p.status === statusFilter
      ),
    [mesh.proposals, statusFilter]
  );

  const activeProposal =
    filtered.find((p) => p.id === selectedProposalId) ??
    filtered[0] ??
    mesh.proposals[0];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Smart Resource Redistribution Hub
            </h1>
            <p className="text-sm text-muted-foreground">
              Click any animated route or queue item to edit quantities with live
              safety-stock, FEFO expiry, and cold-chain constraint checks.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              ['ALL', 'PROPOSED', 'APPROVED', 'DISPATCHED', 'RECEIVED', 'REJECTED'] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                  statusFilter === st
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-card border-border text-muted-foreground hover:text-foreground'
                )}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 h-[460px]">
            <MeshMap
              facilities={dataset.facilities}
              forecasts={mesh.forecasts}
              proposals={mesh.proposals}
              selectedProposalId={activeProposal?.id ?? null}
              outageFacilityId={simParams.outageFacilityId}
              darkMode={darkMode}
              onSelectProposal={(id) => setSelectedProposalId(id)}
            />
          </div>

          <div className="lg:col-span-5">
            {activeProposal ? (
              <TransferProposalCard proposal={activeProposal} />
            ) : (
              <Card className="p-8 text-center text-sm text-muted-foreground">
                No transfer proposals match the current filter.
              </Card>
            )}
          </div>
        </div>

        {/* Proposal Queue */}
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display font-semibold text-sm">
              Redistribution Proposal Queue ({filtered.length})
            </h2>
            <span className="text-xs text-muted-foreground">
              Workflow: Proposed → Approved/Rejected → Dispatched → Received
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">ID</th>
                  <th className="text-left px-4 py-3 font-semibold">Medicine</th>
                  <th className="text-left px-4 py-3 font-semibold">Route</th>
                  <th className="text-right px-4 py-3 font-semibold">Qty</th>
                  <th className="text-right px-4 py-3 font-semibold">Cover Gain</th>
                  <th className="text-right px-4 py-3 font-semibold">Wastage Saved</th>
                  <th className="text-right px-4 py-3 font-semibold">Score</th>
                  <th className="text-center px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filtered.map((p) => {
                  const donor = facMap.get(p.donorFacilityId)?.shortName;
                  const rec = facMap.get(p.receiverFacilityId)?.shortName;
                  const med = medMap.get(p.medicineId)?.name;
                  const isSel = p.id === activeProposal?.id;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProposalId(p.id)}
                      className={cn(
                        'cursor-pointer hover:bg-muted/50 transition-colors',
                        isSel && 'bg-teal-500/10'
                      )}
                    >
                      <td className="px-4 py-2.5 font-mono text-xs font-bold">
                        {p.id}
                      </td>
                      <td className="px-4 py-2.5 font-medium">{med}</td>
                      <td className="px-4 py-2.5 text-xs">
                        {donor} → {rec}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold">
                        {p.quantity}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        +{p.stockoutAvoidedDays}d
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {formatInr(p.wastagePreventedInr)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {p.confidenceScore}%
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
