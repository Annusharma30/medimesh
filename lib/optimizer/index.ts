import {
  Batch,
  ConstraintChecks,
  ExpiryRiskItem,
  Facility,
  Forecast,
  Medicine,
  SimulationParams,
  TransferProposal,
} from '@/types';
import { diffDays, haversineKm } from '@/lib/utils';

export const MAX_TRANSFER_DISTANCE_KM = 110;
export const STANDARD_VEHICLE_CAPACITY = 450;
export const COLD_CHAIN_VEHICLE_CAPACITY = 160;
export const TARGET_RECEIVER_COVER_DAYS = 16;

export function getVehicleCapacity(coldChainRequired: boolean): number {
  return coldChainRequired
    ? COLD_CHAIN_VEHICLE_CAPACITY
    : STANDARD_VEHICLE_CAPACITY;
}

export function validateTransferConstraints(input: {
  quantity: number;
  donorCurrentStock: number;
  donorSafetyStock: number;
  batchQuantity: number;
  batchDaysToExpiry: number;
  receiverDaysOfCoverBefore: number;
  receiverDailyDemand: number;
  distanceKm: number;
  coldChainRequired: boolean;
  coldChainVehicleAssigned: boolean;
  receiverColdChainCapacity: number;
}): ConstraintChecks {
  const {
    quantity,
    donorCurrentStock,
    donorSafetyStock,
    batchQuantity,
    batchDaysToExpiry,
    receiverDaysOfCoverBefore,
    receiverDailyDemand,
    distanceKm,
    coldChainRequired,
    coldChainVehicleAssigned,
    receiverColdChainCapacity,
  } = input;

  const messages: string[] = [];

  const donorSafetyStockOk =
    quantity > 0 &&
    quantity <= batchQuantity &&
    donorCurrentStock - quantity >= donorSafetyStock;
  if (!donorSafetyStockOk) {
    if (quantity <= 0) {
      messages.push('Quantity must be greater than 0.');
    } else if (quantity > batchQuantity) {
      messages.push(`Quantity exceeds batch availability (${batchQuantity}).`);
    } else {
      messages.push(
        `Violates donor safety stock (${donorCurrentStock - quantity} left < ${donorSafetyStock} required).`
      );
    }
  }

  // Received stock must be consumed before the batch expires
  const consumptionDaysForTransfer =
    quantity / Math.max(0.1, receiverDailyDemand);
  const totalCoverNeededToFinishBatch =
    receiverDaysOfCoverBefore + consumptionDaysForTransfer;
  const expiryOutlastsNeedOk =
    batchDaysToExpiry >= 5 &&
    batchDaysToExpiry >= Math.ceil(totalCoverNeededToFinishBatch);
  if (!expiryOutlastsNeedOk) {
    messages.push(
      `Batch expires in ${batchDaysToExpiry}d, before receiver would finish it (~${Math.ceil(totalCoverNeededToFinishBatch)}d).`
    );
  }

  const coldChainOk =
    !coldChainRequired ||
    (coldChainVehicleAssigned && quantity <= receiverColdChainCapacity);
  if (!coldChainOk) {
    messages.push('Cold-chain insulated vehicle or receiver storage capacity missing.');
  }

  const maxCap = getVehicleCapacity(coldChainRequired);
  const capacityOk = quantity <= maxCap;
  if (!capacityOk) {
    messages.push(`Exceeds vehicle capacity (${maxCap} units).`);
  }

  const distanceOk = distanceKm <= MAX_TRANSFER_DISTANCE_KM;
  if (!distanceOk) {
    messages.push(
      `Distance ${distanceKm} km exceeds ${MAX_TRANSFER_DISTANCE_KM} km district limit.`
    );
  }

  const allPassed =
    donorSafetyStockOk &&
    expiryOutlastsNeedOk &&
    coldChainOk &&
    capacityOk &&
    distanceOk;

  if (allPassed) {
    messages.push('All 5 safety, FEFO expiry, cold-chain, capacity & distance checks passed.');
  }

  return {
    donorSafetyStockOk,
    expiryOutlastsNeedOk,
    coldChainOk,
    capacityOk,
    distanceOk,
    allPassed,
    messages,
  };
}

/**
 * Computes optimal redistribution transfer proposals across the supply mesh.
 */
export function generateTransferProposals(params: {
  facilities: Facility[];
  medicines: Medicine[];
  batches: Batch[];
  forecasts: Forecast[];
  expiryItems: ExpiryRiskItem[];
  referenceDate: string;
  simParams: SimulationParams;
}): TransferProposal[] {
  const {
    facilities,
    medicines,
    batches,
    forecasts,
    expiryItems,
    referenceDate,
    simParams,
  } = params;

  const facilityMap = new Map(facilities.map((f) => [f.id, f]));
  const medicineMap = new Map(medicines.map((m) => [m.id, m]));
  const forecastMap = new Map(
    forecasts.map((fc) => [`${fc.facilityId}|${fc.medicineId}`, fc])
  );
  const expiryMap = new Map(expiryItems.map((ex) => [ex.batchId, ex]));

  // Track mutable remaining balances during optimization
  const remainingDonorStock = new Map<string, number>();
  for (const fc of forecasts) {
    remainingDonorStock.set(`${fc.facilityId}|${fc.medicineId}`, fc.currentStock);
  }
  const remainingBatchQty = new Map<string, number>();
  for (const b of batches) {
    remainingBatchQty.set(b.id, b.quantity);
  }

  // Receivers: facilities with < 12 days of cover (Critical, High, or low Watch)
  // Exclude warehouse as a receiver and exclude outage facility from receiving
  const needyForecasts = forecasts
    .filter((fc) => {
      const fac = facilityMap.get(fc.facilityId);
      if (!fac || fac.type === 'WAREHOUSE') return false;
      if (simParams.outageFacilityId === fac.id) return false;
      return fc.daysOfCover < 11;
    })
    .sort((a, b) => a.daysOfCover - b.daysOfCover);

  const proposals: TransferProposal[] = [];
  let seq = 1;

  for (const recFc of needyForecasts) {
    const receiver = facilityMap.get(recFc.facilityId);
    const medicine = medicineMap.get(recFc.medicineId);
    if (!receiver || !medicine) continue;

    const targetStock = Math.ceil(
      recFc.avgDailyDemand * TARGET_RECEIVER_COVER_DAYS
    );
    let deficit = Math.max(0, targetStock - recFc.currentStock);
    if (deficit < 2) continue;

    // Candidate donor batches for same medicine
    const candidateBatches = batches.filter((b) => {
      if (b.medicineId !== medicine.id) return false;
      if (b.facilityId === receiver.id) return false;
      if (simParams.outageFacilityId === b.facilityId) return false;
      const qtyLeft = remainingBatchQty.get(b.id) ?? 0;
      if (qtyLeft <= 0) return false;

      const donor = facilityMap.get(b.facilityId);
      const donorFc = forecastMap.get(`${b.facilityId}|${medicine.id}`);
      if (!donor || !donorFc) return false;

      const donorAvailStock =
        remainingDonorStock.get(`${donor.id}|${medicine.id}`) ?? 0;
      // Donor must retain safety stock AND healthy buffer (at least 10 days or safetyStock)
      const donorMinRetain = Math.max(
        donorFc.safetyStock,
        donor.type === 'WAREHOUSE' ? donorFc.safetyStock : Math.ceil(donorFc.avgDailyDemand * 10)
      );
      if (donorAvailStock - donorMinRetain < 2) return false;

      const dist = haversineKm(donor.lat, donor.lng, receiver.lat, receiver.lng);
      if (dist > MAX_TRANSFER_DISTANCE_KM) return false;

      const daysToExpiry = diffDays(referenceDate, b.expiryDate);
      if (daysToExpiry < 5) return false;

      return true;
    });

    // Score candidates
    const scored = candidateBatches
      .map((batch) => {
        const donor = facilityMap.get(batch.facilityId)!;
        const donorFc = forecastMap.get(`${donor.id}|${medicine.id}`)!;
        const donorAvailStock =
          remainingDonorStock.get(`${donor.id}|${medicine.id}`) ?? 0;
        const donorMinRetain = Math.max(
          donorFc.safetyStock,
          donor.type === 'WAREHOUSE'
            ? donorFc.safetyStock
            : Math.ceil(donorFc.avgDailyDemand * 10)
        );

        const maxFromDonor = Math.max(0, donorAvailStock - donorMinRetain);
        const batchAvail = remainingBatchQty.get(batch.id) ?? 0;
        const daysToExpiry = diffDays(referenceDate, batch.expiryDate);

        // Max quantity that still expires AFTER receiver finishes consuming it
        const maxConsumableBeforeExpiry = Math.max(
          0,
          Math.floor(
            (daysToExpiry - recFc.daysOfCover - 0.5) *
              Math.max(0.2, recFc.avgDailyDemand)
          )
        );

        const vehicleCap = getVehicleCapacity(medicine.coldChainRequired);
        const maxAllowed = Math.min(
          maxFromDonor,
          batchAvail,
          maxConsumableBeforeExpiry,
          vehicleCap,
          receiver.coldChainCapacityUnits
        );

        if (maxAllowed < 2) return null;

        const proposedQty = Math.min(deficit, maxAllowed);
        const dist = haversineKm(donor.lat, donor.lng, receiver.lat, receiver.lng);
        const expItem = expiryMap.get(batch.id);
        const expiryAtRiskUnits = expItem?.expectedToExpireUnused ?? 0;

        // Score components (0-100)
        const urgencyScore = Math.min(40, Math.round((12 - recFc.daysOfCover) * 3.8));
        const expiryReliefScore =
          expiryAtRiskUnits > 0
            ? Math.min(30, 14 + Math.round((expiryAtRiskUnits / Math.max(1, batch.quantity)) * 16))
            : Math.max(2, Math.round(12 * (1 - Math.min(1, daysToExpiry / 180))));
        const transportScore = Math.max(2, Math.round(15 * (1 - dist / MAX_TRANSFER_DISTANCE_KM)));
        const cushionRatio = Math.min(
          1,
          (donorAvailStock - donorFc.safetyStock) / Math.max(10, donorAvailStock)
        );
        const safetyProtectionScore = Math.round(15 * cushionRatio);
        const totalScore =
          urgencyScore + expiryReliefScore + transportScore + safetyProtectionScore;

        return {
          batch,
          donor,
          donorFc,
          donorAvailStock,
          maxAllowed,
          proposedQty,
          dist,
          daysToExpiry,
          expiryAtRiskUnits,
          scoreBreakdown: {
            urgencyScore,
            expiryReliefScore,
            transportScore,
            safetyProtectionScore,
            totalScore,
          },
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.scoreBreakdown.totalScore - a.scoreBreakdown.totalScore);

    if (scored.length === 0) continue;

    const best = scored[0];
    const checks = validateTransferConstraints({
      quantity: best.proposedQty,
      donorCurrentStock: best.donorAvailStock,
      donorSafetyStock: best.donorFc.safetyStock,
      batchQuantity: remainingBatchQty.get(best.batch.id) ?? best.batch.quantity,
      batchDaysToExpiry: best.daysToExpiry,
      receiverDaysOfCoverBefore: recFc.daysOfCover,
      receiverDailyDemand: recFc.avgDailyDemand,
      distanceKm: best.dist,
      coldChainRequired: medicine.coldChainRequired,
      coldChainVehicleAssigned: medicine.coldChainRequired,
      receiverColdChainCapacity: receiver.coldChainCapacityUnits,
    });

    if (!checks.allPassed) continue;

    // Deduct allocated quantities
    remainingDonorStock.set(
      `${best.donor.id}|${medicine.id}`,
      best.donorAvailStock - best.proposedQty
    );
    remainingBatchQty.set(
      best.batch.id,
      (remainingBatchQty.get(best.batch.id) ?? 0) - best.proposedQty
    );
    deficit -= best.proposedQty;

    const addedDays =
      Math.round(
        (best.proposedQty / Math.max(0.2, recFc.avgDailyDemand)) * 10
      ) / 10;
    const daysAfter = Math.round((recFc.daysOfCover + addedDays) * 10) / 10;
    const rescuedUnits = Math.min(best.proposedQty, best.expiryAtRiskUnits);
    const wastagePreventedInr = Math.round(rescuedUnits * medicine.unitCostInr);

    const speedKmh = medicine.coldChainRequired ? 32 : 38;
    const etaHours = Math.max(
      0.5,
      Math.round((best.dist / speedKmh + 0.5) * 10) / 10
    );
    const transportCostInr = Math.round(
      (medicine.coldChainRequired ? 420 : 180) +
        best.dist * (medicine.coldChainRequired ? 24 : 14)
    );

    const confidenceScore = Math.min(
      98,
      Math.max(72, Math.round(best.scoreBreakdown.totalScore * 0.95 + 10))
    );

    proposals.push({
      id: `TP-${String(seq++).padStart(3, '0')}`,
      medicineId: medicine.id,
      batchId: best.batch.id,
      batchNo: best.batch.batchNo,
      batchExpiryDate: best.batch.expiryDate,
      donorFacilityId: best.donor.id,
      receiverFacilityId: receiver.id,
      quantity: best.proposedQty,
      maxAllowedQuantity: best.maxAllowed,
      donorCurrentStock: best.donorAvailStock,
      donorSafetyStock: best.donorFc.safetyStock,
      receiverCurrentStock: recFc.currentStock,
      receiverDaysOfCoverBefore: recFc.daysOfCover,
      receiverDaysOfCoverAfter: daysAfter,
      distanceKm: best.dist,
      etaHours,
      transportCostInr,
      coldChainRequired: medicine.coldChainRequired,
      coldChainVehicleAssigned: medicine.coldChainRequired,
      vehicleCapacityUnits: getVehicleCapacity(medicine.coldChainRequired),
      stockoutAvoidedDays: addedDays,
      wastagePreventedInr,
      confidenceScore,
      scoreBreakdown: best.scoreBreakdown,
      constraintChecks: checks,
      status: 'PROPOSED',
      createdAt: `${referenceDate}T08:00:00Z`,
      updatedAt: `${referenceDate}T08:00:00Z`,
    });
  }

  return proposals.sort(
    (a, b) => b.scoreBreakdown.totalScore - a.scoreBreakdown.totalScore
  );
}
