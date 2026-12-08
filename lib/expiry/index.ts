import {
  Batch,
  ExpiryAction,
  ExpiryRiskItem,
  Forecast,
  RiskLevel,
} from '@/types';
import { diffDays } from '@/lib/utils';

/**
 * Evaluates batch-level expiry risk using FEFO (First-Expired, First-Out) depletion
 * against the facility+medicine demand forecast.
 */
export function evaluateBatchExpiry(params: {
  batches: Batch[];
  forecast: Forecast;
  referenceDate: string;
}): ExpiryRiskItem[] {
  const { batches, forecast, referenceDate } = params;

  const sorted = [...batches]
    .filter((b) => b.quantity > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  let cumulativeConsumedBeforeWindow = 0;

  return sorted.map((batch, index) => {
    const daysToExpiry = diffDays(referenceDate, batch.expiryDate);
    const fefoRank = index + 1;

    if (daysToExpiry <= 0) {
      const wastageValueInr = Math.round(batch.quantity * batch.unitCostInr);
      return {
        batchId: batch.id,
        batchNo: batch.batchNo,
        facilityId: batch.facilityId,
        medicineId: batch.medicineId,
        currentQty: batch.quantity,
        expiryDate: batch.expiryDate,
        daysToExpiry,
        expectedConsumedBeforeExpiry: 0,
        expectedToExpireUnused: batch.quantity,
        wastageValueInr,
        recommendedAction: 'RETURN_TO_SUPPLIER',
        severity: 'CRITICAL',
        fefoRank,
      };
    }

    // Total cumulative demand between referenceDate and batch expiry
    const totalDemandUntilExpiry = computeCumulativeDemand(
      forecast,
      daysToExpiry
    );

    const remainingDemandForBatch = Math.max(
      0,
      totalDemandUntilExpiry - cumulativeConsumedBeforeWindow
    );

    const expectedConsumedBeforeExpiry = Math.min(
      batch.quantity,
      Math.round(remainingDemandForBatch)
    );
    cumulativeConsumedBeforeWindow += expectedConsumedBeforeExpiry;

    const expectedToExpireUnused = Math.max(
      0,
      batch.quantity - expectedConsumedBeforeExpiry
    );
    const wastageValueInr = Math.round(
      expectedToExpireUnused * batch.unitCostInr
    );

    const recommendedAction = pickExpiryAction({
      daysToExpiry,
      expectedToExpireUnused,
      fefoRank,
    });

    const severity = classifyExpirySeverity({
      daysToExpiry,
      expectedToExpireUnused,
      currentQty: batch.quantity,
    });

    return {
      batchId: batch.id,
      batchNo: batch.batchNo,
      facilityId: batch.facilityId,
      medicineId: batch.medicineId,
      currentQty: batch.quantity,
      expiryDate: batch.expiryDate,
      daysToExpiry,
      expectedConsumedBeforeExpiry,
      expectedToExpireUnused,
      wastageValueInr,
      recommendedAction,
      severity,
      fefoRank,
    };
  });
}

function computeCumulativeDemand(forecast: Forecast, days: number): number {
  if (days <= 0) return 0;
  let sum = 0;
  const horizon = Math.min(days, forecast.dailyForecast.length);
  for (let i = 0; i < horizon; i++) {
    sum += forecast.dailyForecast[i].predicted;
  }
  if (days > forecast.dailyForecast.length) {
    sum +=
      (days - forecast.dailyForecast.length) *
      Math.max(0.1, forecast.avgDailyDemand);
  }
  return sum;
}

function pickExpiryAction(input: {
  daysToExpiry: number;
  expectedToExpireUnused: number;
  fefoRank: number;
}): ExpiryAction {
  const { daysToExpiry, expectedToExpireUnused } = input;
  if (expectedToExpireUnused > 0) {
    if (daysToExpiry <= 7) {
      return expectedToExpireUnused >= 15 ? 'RETURN_TO_SUPPLIER' : 'DONATE';
    }
    if (daysToExpiry <= 40) {
      return 'TRANSFER_OUT';
    }
    if (daysToExpiry <= 75) {
      return 'PRIORITISE_DISPENSING';
    }
    return 'TRANSFER_OUT';
  }
  return 'USE_FIRST';
}

function classifyExpirySeverity(input: {
  daysToExpiry: number;
  expectedToExpireUnused: number;
  currentQty: number;
}): RiskLevel {
  const { daysToExpiry, expectedToExpireUnused } = input;
  if (daysToExpiry <= 0 || (expectedToExpireUnused > 0 && daysToExpiry <= 20)) {
    return 'CRITICAL';
  }
  if (expectedToExpireUnused > 0 && daysToExpiry <= 45) {
    return 'HIGH';
  }
  if (expectedToExpireUnused > 0 || daysToExpiry <= 35) {
    return 'WATCH';
  }
  return 'SAFE';
}
