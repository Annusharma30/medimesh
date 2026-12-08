import { describe, it, expect } from 'vitest';
import { validateTransferConstraints } from '@/lib/optimizer';
import { loadDataset } from '@/data/seed';
import { runMeshPipeline } from '@/lib/simulation';

describe('Redistribution Optimizer & Hard Constraints', () => {
  it('enforces donor safety stock, expiry outlasting need, cold-chain, capacity, and distance', () => {
    const valid = validateTransferConstraints({
      quantity: 20,
      donorCurrentStock: 100,
      donorSafetyStock: 15,
      batchQuantity: 50,
      batchDaysToExpiry: 30,
      receiverDaysOfCoverBefore: 4,
      receiverDailyDemand: 1.5, // 4 + 20/1.5 = 17.3d < 30d
      distanceKm: 18,
      coldChainRequired: true,
      coldChainVehicleAssigned: true,
      receiverColdChainCapacity: 200,
    });
    expect(valid.allPassed).toBe(true);

    // Violate donor safety stock
    const unsafeDonor = validateTransferConstraints({
      quantity: 90,
      donorCurrentStock: 100,
      donorSafetyStock: 15,
      batchQuantity: 95,
      batchDaysToExpiry: 60,
      receiverDaysOfCoverBefore: 4,
      receiverDailyDemand: 5,
      distanceKm: 18,
      coldChainRequired: false,
      coldChainVehicleAssigned: false,
      receiverColdChainCapacity: 200,
    });
    expect(unsafeDonor.donorSafetyStockOk).toBe(false);
    expect(unsafeDonor.allPassed).toBe(false);

    // Violate expiry outlasting receiver days of need
    const badExpiry = validateTransferConstraints({
      quantity: 40,
      donorCurrentStock: 100,
      donorSafetyStock: 10,
      batchQuantity: 50,
      batchDaysToExpiry: 15,
      receiverDaysOfCoverBefore: 4,
      receiverDailyDemand: 2, // 4 + 40/2 = 24d > 15d expiry!
      distanceKm: 12,
      coldChainRequired: false,
      coldChainVehicleAssigned: false,
      receiverColdChainCapacity: 200,
    });
    expect(badExpiry.expiryOutlastsNeedOk).toBe(false);
    expect(badExpiry.allPassed).toBe(false);

    // Violate cold chain
    const noColdChain = validateTransferConstraints({
      quantity: 15,
      donorCurrentStock: 100,
      donorSafetyStock: 10,
      batchQuantity: 50,
      batchDaysToExpiry: 60,
      receiverDaysOfCoverBefore: 4,
      receiverDailyDemand: 2,
      distanceKm: 12,
      coldChainRequired: true,
      coldChainVehicleAssigned: false,
      receiverColdChainCapacity: 200,
    });
    expect(noColdChain.coldChainOk).toBe(false);
    expect(noColdChain.allPassed).toBe(false);
  });

  it('satisfies Judge Demo Scenario acceptance criteria (A=5/80/20, B=100/10/15, C=20/15/120)', () => {
    const dataset = loadDataset('JUDGE_DEMO');
    const result = runMeshPipeline({ dataset });

    const aMedX = result.forecasts.find(
      (f) => f.facilityId === 'fac-a' && f.medicineId === 'med-x'
    );
    expect(aMedX).toBeDefined();
    expect(aMedX!.currentStock).toBe(5);
    expect(aMedX!.daysOfCover).toBeGreaterThanOrEqual(3.2);
    expect(aMedX!.daysOfCover).toBeLessThanOrEqual(5.0);
    expect(aMedX!.riskLevel).toBe('CRITICAL');

    // Check Facility B has surplus & expiring batch for Medicine X
    const bExpiryX = result.expiryItems.find(
      (e) =>
        e.facilityId === 'fac-b' &&
        e.medicineId === 'med-x' &&
        e.expectedToExpireUnused > 0
    );
    expect(bExpiryX).toBeDefined();

    // System must propose B -> A transfer for Medicine X with all constraints checked
    const bToA = result.proposals.find(
      (p) =>
        p.donorFacilityId === 'fac-b' &&
        p.receiverFacilityId === 'fac-a' &&
        p.medicineId === 'med-x'
    );
    expect(bToA).toBeDefined();
    expect(bToA!.quantity).toBeGreaterThan(0);
    expect(bToA!.constraintChecks.allPassed).toBe(true);
    expect(bToA!.status).toBe('PROPOSED');
  });
});
