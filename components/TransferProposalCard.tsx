'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  Truck,
  PackageCheck,
  Snowflake,
  ShieldAlert,
} from 'lucide-react';
import { TransferProposal } from '@/types';
import { useMesh } from './MeshContext';
import { Button, Card, StatusBadge } from './ui/primitives';
import { validateTransferConstraints } from '@/lib/optimizer';
import { diffDays, formatInr, haversineKm, cn } from '@/lib/utils';

export function TransferProposalCard({
  proposal,
}: {
  proposal: TransferProposal;
}) {
  const {
    dataset,
    mesh,
    canApproveTransfers,
    role,
    updateProposalQuantity,
    transitionProposalStatus,
  } = useMesh();

  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const donor = dataset.facilities.find(
    (f) => f.id === proposal.donorFacilityId
  );
  const receiver = dataset.facilities.find(
    (f) => f.id === proposal.receiverFacilityId
  );
  const medicine = dataset.medicines.find((m) => m.id === proposal.medicineId);
  const batch = dataset.batches.find((b) => b.id === proposal.batchId);
  const recFc = mesh.forecasts.find(
    (f) =>
      f.facilityId === proposal.receiverFacilityId &&
      f.medicineId === proposal.medicineId
  );

  // Live constraint re-validation whenever quantity changes
  const liveChecks = useMemo(() => {
    if (!donor || !receiver || !medicine || !batch || !recFc) {
      return proposal.constraintChecks;
    }
    return validateTransferConstraints({
      quantity: proposal.quantity,
      donorCurrentStock: proposal.donorCurrentStock,
      donorSafetyStock: proposal.donorSafetyStock,
      batchQuantity: batch.quantity,
      batchDaysToExpiry: diffDays(dataset.referenceDate, batch.expiryDate),
      receiverDaysOfCoverBefore: proposal.receiverDaysOfCoverBefore,
      receiverDailyDemand: recFc.avgDailyDemand,
      distanceKm: haversineKm(donor.lat, donor.lng, receiver.lat, receiver.lng),
      coldChainRequired: medicine.coldChainRequired,
      coldChainVehicleAssigned: proposal.coldChainVehicleAssigned,
      receiverColdChainCapacity: receiver.coldChainCapacityUnits,
    });
  }, [batch, dataset.referenceDate, donor, medicine, proposal, recFc, receiver]);

  const handleAction = (nextStatus: TransferProposal['status']) => {
    setErrorMsg(null);
    const res = transitionProposalStatus(
      proposal.id,
      nextStatus,
      reason.trim() || undefined
    );
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Action blocked by safety policy.');
    } else {
      setReason('');
    }
  };

  if (!donor || !receiver || !medicine) return null;

  const isEditable = proposal.status === 'PROPOSED';

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300">
              {proposal.id}
            </span>
            <StatusBadge status={proposal.status} />
            {proposal.coldChainRequired && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                <Snowflake className="w-3 h-3" />
                2–8°C Cold Chain
              </span>
            )}
          </div>
          <h3 className="font-display font-semibold text-base mt-1.5">
            {medicine.name}
          </h3>
          <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
            <span className="font-medium text-foreground">{donor.shortName}</span>
            <ArrowRight className="w-3.5 h-3.5 text-teal-500" />
            <span className="font-medium text-foreground">
              {receiver.shortName}
            </span>
            <span>· Batch {proposal.batchNo}</span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Match Score
          </div>
          <div className="font-mono text-lg font-bold text-teal-600 dark:text-teal-400">
            {proposal.confidenceScore}%
          </div>
        </div>
      </div>

      {/* Key impact KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="rounded-lg bg-muted/50 p-2.5">
          <div className="text-muted-foreground text-[10px] uppercase">
            Stockout Avoided
          </div>
          <div className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
            +{proposal.stockoutAvoidedDays} days
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-2.5">
          <div className="text-muted-foreground text-[10px] uppercase">
            Wastage Saved
          </div>
          <div className="font-mono font-bold text-sm">
            {formatInr(proposal.wastagePreventedInr)}
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-2.5">
          <div className="text-muted-foreground text-[10px] uppercase">
            Route / ETA
          </div>
          <div className="font-mono font-bold text-sm">
            {proposal.distanceKm} km · {proposal.etaHours}h
          </div>
        </div>
        <div className="rounded-lg bg-muted/50 p-2.5">
          <div className="text-muted-foreground text-[10px] uppercase">
            Transport Cost
          </div>
          <div className="font-mono font-bold text-sm">
            {formatInr(proposal.transportCostInr)}
          </div>
        </div>
      </div>

      {/* Editable Quantity + Live Constraint Validation */}
      <div className="rounded-lg border border-border p-3 space-y-2.5 bg-background/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <label
              htmlFor={`qty-${proposal.id}`}
              className="text-xs font-semibold block"
            >
              Transfer Quantity ({medicine.unit})
            </label>
            <span className="text-[11px] text-muted-foreground">
              Donor on-hand: {proposal.donorCurrentStock} (safety floor:{' '}
              {proposal.donorSafetyStock}) · Max safe: {proposal.maxAllowedQuantity}
            </span>
          </div>
          <input
            id={`qty-${proposal.id}`}
            type="number"
            min={1}
            max={proposal.donorCurrentStock}
            disabled={!isEditable}
            value={proposal.quantity}
            onChange={(e) =>
              updateProposalQuantity(proposal.id, Number(e.target.value) || 1)
            }
            className="w-24 h-9 px-2.5 rounded-lg border border-input bg-card font-mono text-sm font-bold text-right focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
          {[
            { label: 'Donor Safety Stock', ok: liveChecks.donorSafetyStockOk },
            { label: 'Expiry Outlasts Need', ok: liveChecks.expiryOutlastsNeedOk },
            { label: 'Cold-Chain Ready', ok: liveChecks.coldChainOk },
            { label: 'Vehicle Capacity', ok: liveChecks.capacityOk },
            { label: 'Distance Limit', ok: liveChecks.distanceOk },
          ].map((chk) => (
            <div
              key={chk.label}
              className={cn(
                'flex items-center gap-1.5 px-2 py-1 rounded border',
                chk.ok
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
              )}
            >
              {chk.ok ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <XCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{chk.label}</span>
            </div>
          ))}
        </div>

        <p
          className={cn(
            'text-[11px]',
            liveChecks.allPassed ? 'text-muted-foreground' : 'text-red-500 font-medium'
          )}
        >
          {liveChecks.messages.join(' ')}
        </p>
      </div>

      {/* Role Gate Banner */}
      {!canApproveTransfers && proposal.status === 'PROPOSED' && (
        <div className="flex items-center gap-2 text-xs rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-amber-800 dark:text-amber-300">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            Role <strong>{role}</strong> has read/propose access only. Switch
            role to <strong>Facility In-charge</strong> or{' '}
            <strong>District Health Officer</strong> to approve.
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
          {errorMsg}
        </div>
      )}

      {/* Workflow Actions */}
      <div className="space-y-2">
        {proposal.status === 'PROPOSED' && (
          <>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional approval / rejection note for audit log..."
              className="w-full h-8 px-3 rounded-lg border border-input bg-background text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                disabled={!canApproveTransfers || !liveChecks.allPassed}
                onClick={() => handleAction('APPROVED')}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve Transfer
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!canApproveTransfers}
                onClick={() => handleAction('REJECTED')}
              >
                <XCircle className="w-3.5 h-3.5 text-red-500" />
                Reject
              </Button>
            </div>
          </>
        )}

        {proposal.status === 'APPROVED' && (
          <Button
            variant="secondary"
            size="sm"
            className="w-full"
            onClick={() => handleAction('DISPATCHED')}
          >
            <Truck className="w-3.5 h-3.5" />
            Mark Dispatched ({proposal.coldChainRequired ? 'Cold-Chain Van' : 'District Van'})
          </Button>
        )}

        {proposal.status === 'DISPATCHED' && (
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            onClick={() => handleAction('RECEIVED')}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            Confirm Received at {receiver.shortName}
          </Button>
        )}

        {(proposal.status === 'RECEIVED' || proposal.status === 'REJECTED') && (
          <div className="text-xs text-muted-foreground">
            {proposal.approvedBy && (
              <span>
                Actioned by <strong>{proposal.approvedBy}</strong>
                {proposal.reason ? ` — "${proposal.reason}"` : ''}
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
