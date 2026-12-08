import {
  Alert,
  ExpiryRiskItem,
  Forecast,
  MeshHealthMetrics,
  NetworkDataset,
  PurchaseRequest,
  SimulationParams,
  TransferProposal,
} from '@/types';
import { classifyRisk, computeForecast, DEFAULT_SIMULATION_PARAMS } from '@/lib/forecast';
import { evaluateBatchExpiry } from '@/lib/expiry';
import { generateTransferProposals } from '@/lib/optimizer';
import { computeProcurementPlan } from '@/lib/procurement';
import { formatCountdown } from '@/lib/utils';

export interface ComputedMeshState {
  forecasts: Forecast[];
  expiryItems: ExpiryRiskItem[];
  proposals: TransferProposal[];
  procurement: PurchaseRequest[];
  alerts: Alert[];
  health: MeshHealthMetrics;
}

/**
 * Runs the entire MediMesh analytical pipeline synchronously and deterministically
 * from a NetworkDataset + SimulationParams + any existing proposal status overrides.
 */
export function runMeshPipeline(input: {
  dataset: NetworkDataset;
  simParams?: SimulationParams;
  proposalOverrides?: Record<
    string,
    Pick<TransferProposal, 'status' | 'quantity' | 'approvedBy' | 'approvedRole' | 'reason' | 'updatedAt'>
  >;
}): ComputedMeshState {
  const {
    dataset,
    simParams = DEFAULT_SIMULATION_PARAMS,
    proposalOverrides = {},
  } = input;

  // Group consumption history & batches by facility|medicine
  const historyByPair = new Map<string, typeof dataset.consumptionHistory>();
  for (const rec of dataset.consumptionHistory) {
    const key = `${rec.facilityId}|${rec.medicineId}`;
    const arr = historyByPair.get(key);
    if (arr) arr.push(rec);
    else historyByPair.set(key, [rec]);
  }

  const batchesByPair = new Map<string, typeof dataset.batches>();
  const stockByPair = new Map<string, number>();
  for (const batch of dataset.batches) {
    const key = `${batch.facilityId}|${batch.medicineId}`;
    const arr = batchesByPair.get(key);
    if (arr) arr.push(batch);
    else batchesByPair.set(key, [batch]);
    stockByPair.set(key, (stockByPair.get(key) ?? 0) + batch.quantity);
  }

  // 1. Base Forecasts
  const baseForecasts: Forecast[] = [];
  for (const facility of dataset.facilities) {
    for (const medicine of dataset.medicines) {
      const key = `${facility.id}|${medicine.id}`;
      const history = historyByPair.get(key) ?? [];
      const currentStock = stockByPair.get(key) ?? 0;
      const fc = computeForecast({
        facility,
        medicine,
        currentStock,
        history,
        referenceDate: dataset.referenceDate,
        simParams,
      });
      baseForecasts.push(fc);
    }
  }

  // 2. Expiry Evaluation (FEFO)
  const expiryItems: ExpiryRiskItem[] = [];
  for (const fc of baseForecasts) {
    const key = `${fc.facilityId}|${fc.medicineId}`;
    const pairBatches = batchesByPair.get(key) ?? [];
    expiryItems.push(
      ...evaluateBatchExpiry({
        batches: pairBatches,
        forecast: fc,
        referenceDate: dataset.referenceDate,
      })
    );
  }

  // 3. Redistribution Proposals
  const generatedProposals = generateTransferProposals({
    facilities: dataset.facilities,
    medicines: dataset.medicines,
    batches: dataset.batches,
    forecasts: baseForecasts,
    expiryItems,
    referenceDate: dataset.referenceDate,
    simParams,
  });

  // Apply user overrides (quantity edits, approvals, rejections, dispatches)
  const proposals: TransferProposal[] = generatedProposals.map((p) => {
    const ov = proposalOverrides[p.id];
    if (!ov) return p;
    const med = dataset.medicines.find((m) => m.id === p.medicineId);
    const recFc = baseForecasts.find(
      (f) => f.facilityId === p.receiverFacilityId && f.medicineId === p.medicineId
    );
    const qty = ov.quantity ?? p.quantity;
    const addedDays =
      recFc && med
        ? Math.round((qty / Math.max(0.2, recFc.avgDailyDemand)) * 10) / 10
        : p.stockoutAvoidedDays;
    return {
      ...p,
      ...ov,
      quantity: qty,
      stockoutAvoidedDays: addedDays,
      receiverDaysOfCoverAfter:
        Math.round((p.receiverDaysOfCoverBefore + addedDays) * 10) / 10,
    };
  });

  // 4. Time Machine projection (0-30 days forward, with or without recommended/approved transfers)
  const tmDays = simParams.timeMachineDays;
  const forecasts: Forecast[] = baseForecasts.map((fc) => {
    // Compute incoming/outgoing transfer adjustments if Time Machine applies actions OR proposals are approved/dispatched/received
    const activeIncoming = proposals
      .filter(
        (p) =>
          p.receiverFacilityId === fc.facilityId &&
          p.medicineId === fc.medicineId &&
          p.status !== 'REJECTED' &&
          (simParams.applyRecommendations ||
            p.status === 'APPROVED' ||
            p.status === 'DISPATCHED' ||
            p.status === 'RECEIVED')
      )
      .reduce((s, p) => s + p.quantity, 0);

    const activeOutgoing = proposals
      .filter(
        (p) =>
          p.donorFacilityId === fc.facilityId &&
          p.medicineId === fc.medicineId &&
          p.status !== 'REJECTED' &&
          (simParams.applyRecommendations ||
            p.status === 'APPROVED' ||
            p.status === 'DISPATCHED' ||
            p.status === 'RECEIVED')
      )
      .reduce((s, p) => s + p.quantity, 0);

    const netTransferDelta = activeIncoming - activeOutgoing;

    // Also store projectedStockWithActions on dailyForecast for charts
    const dailyWithActions = fc.dailyForecast.map((pt) => ({
      ...pt,
      projectedStockWithActions: Math.max(
        0,
        Math.round((pt.projectedStock + netTransferDelta) * 10) / 10
      ),
    }));

    if (tmDays === 0 && !simParams.applyRecommendations && netTransferDelta === 0) {
      return { ...fc, dailyForecast: dailyWithActions };
    }

    // Shift stock forward by tmDays
    const baseAtDay =
      tmDays === 0
        ? fc.currentStock
        : fc.dailyForecast[Math.min(tmDays - 1, fc.dailyForecast.length - 1)]
            ?.projectedStock ?? 0;

    const effectiveStock = Math.max(
      0,
      Math.round(baseAtDay + netTransferDelta)
    );
    const effectiveDays =
      effectiveStock <= 0
        ? 0
        : Math.round((effectiveStock / Math.max(0.1, fc.avgDailyDemand)) * 10) / 10;

    const effectiveRisk =
      simParams.outageFacilityId === fc.facilityId
        ? 'CRITICAL'
        : classifyRisk(effectiveDays);

    return {
      ...fc,
      currentStock: effectiveStock,
      daysOfCover: effectiveDays,
      hoursRemaining: Math.round(effectiveDays * 24),
      riskLevel: effectiveRisk,
      dailyForecast: dailyWithActions,
    };
  });

  // 5. Procurement Plan
  const procurement = computeProcurementPlan({
    medicines: dataset.medicines,
    forecasts,
    proposals,
    inTransitByMedicine: dataset.inTransitByMedicine,
    referenceDate: dataset.referenceDate,
    simParams,
  });

  // 6. Alerts
  const facMap = new Map(dataset.facilities.map((f) => [f.id, f]));
  const medMap = new Map(dataset.medicines.map((m) => [m.id, m]));
  const alerts: Alert[] = forecasts
    .filter((f) => f.riskLevel === 'CRITICAL' || f.riskLevel === 'HIGH')
    .sort((a, b) => a.daysOfCover - b.daysOfCover)
    .slice(0, 14)
    .map((f, idx) => {
      const fac = facMap.get(f.facilityId);
      const med = medMap.get(f.medicineId);
      return {
        id: `ALT-${idx + 1}`,
        timestamp: `${dataset.referenceDate}T08:15:00Z`,
        severity: f.riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        facilityId: f.facilityId,
        medicineId: f.medicineId,
        title: `${f.riskLevel === 'CRITICAL' ? 'Critical' : 'High'} Alert: ${med?.name ?? f.medicineId}`,
        message: `${fac?.shortName ?? f.facilityId} — ${formatCountdown(f.daysOfCover)} left (${f.currentStock} ${med?.unit ?? 'units'})`,
        daysOfCover: f.daysOfCover,
        acknowledged: false,
      };
    });

  // 7. Mesh Health Score (0-100)
  const criticalCount = forecasts.filter((f) => f.riskLevel === 'CRITICAL').length;
  const highCount = forecasts.filter((f) => f.riskLevel === 'HIGH').length;
  const watchCount = forecasts.filter((f) => f.riskLevel === 'WATCH').length;
  const safeCount = forecasts.filter((f) => f.riskLevel === 'SAFE').length;
  const totalPairs = Math.max(1, forecasts.length);

  const wastageAtRiskInr = expiryItems.reduce(
    (sum, e) => sum + e.wastageValueInr,
    0
  );

  const surplusValueInr = forecasts.reduce((sum, f) => {
    const med = medMap.get(f.medicineId);
    const excessUnits = Math.max(0, f.currentStock - f.reorderPoint);
    return sum + excessUnits * (med?.unitCostInr ?? 0);
  }, 0);

  const activeOrAppliedProposals = proposals.filter((p) => p.status !== 'REJECTED');
  const wastageAvoidedInr = proposals
    .filter(
      (p) =>
        p.status !== 'REJECTED' &&
        (simParams.applyRecommendations ||
          p.status === 'APPROVED' ||
          p.status === 'DISPATCHED' ||
          p.status === 'RECEIVED')
    )
    .reduce((sum, p) => sum + p.wastagePreventedInr, 0);

  const shortagesPrevented = proposals.filter(
    (p) =>
      p.status !== 'REJECTED' &&
      (simParams.applyRecommendations ||
        p.status === 'APPROVED' ||
        p.status === 'DISPATCHED' ||
        p.status === 'RECEIVED')
  ).length;

  const riskPenalty =
    ((criticalCount * 4.5 + highCount * 2.2 + watchCount * 0.6) / totalPairs) * 100;
  const score = Math.max(
    18,
    Math.min(99, Math.round(96 - riskPenalty + shortagesPrevented * 1.5))
  );

  const patientsProtectedEst = Math.round(
    activeOrAppliedProposals.reduce((sum, p) => sum + p.quantity * 3.5, 0)
  );

  return {
    forecasts,
    expiryItems,
    proposals,
    procurement,
    alerts,
    health: {
      score,
      criticalCount,
      highCount,
      watchCount,
      safeCount,
      shortagesPrevented,
      wastageAvoidedInr,
      wastageAtRiskInr: Math.max(0, wastageAtRiskInr - wastageAvoidedInr),
      surplusValueInr: Math.round(surplusValueInr),
      patientsProtectedEst,
      openProposalsCount: proposals.filter((p) => p.status === 'PROPOSED').length,
    },
  };
}
