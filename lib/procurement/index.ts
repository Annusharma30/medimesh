import {
  Forecast,
  Medicine,
  PurchaseRequest,
  SimulationParams,
  TransferProposal,
} from '@/types';
import { addDays } from '@/lib/utils';

/**
 * Computes network-wide procurement recommendations (ROP, EOQ, order-by date)
 * for deficits that internal redistribution cannot cover.
 */
export function computeProcurementPlan(params: {
  medicines: Medicine[];
  forecasts: Forecast[];
  proposals: TransferProposal[];
  inTransitByMedicine: Record<string, number>;
  referenceDate: string;
  simParams: SimulationParams;
}): PurchaseRequest[] {
  const {
    medicines,
    forecasts,
    proposals,
    inTransitByMedicine,
    referenceDate,
    simParams,
  } = params;

  return medicines
    .map((med, idx) => {
      const medForecasts = forecasts.filter((f) => f.medicineId === med.id);
      const totalNetworkStock = medForecasts.reduce(
        (sum, f) => sum + f.currentStock,
        0
      );
      const avgNetworkDailyDemand =
        Math.round(
          medForecasts.reduce((sum, f) => sum + f.avgDailyDemand, 0) * 10
        ) / 10;

      const effectiveLeadTime = med.leadTimeDays + simParams.supplierDelayDays;
      const zScore = 1.65; // ~95% service level
      const leadTimeDemand = avgNetworkDailyDemand * effectiveLeadTime;
      const safetyStockUnits = Math.ceil(
        avgNetworkDailyDemand * med.safetyStockDays +
          zScore * med.leadTimeStdDays * avgNetworkDailyDemand * 0.35
      );
      const reorderPointUnits = Math.ceil(leadTimeDemand + safetyStockUnits);

      const inTransitUnits = inTransitByMedicine[med.id] ?? 0;

      // Sum facility deficits (up to leadTime + safetyStockDays horizon)
      let netDeficitBeforeTransfers = 0;
      const affectedFacilityIds: string[] = [];
      let earliestStockoutDays = 999;

      for (const fc of medForecasts) {
        const neededForHorizon = Math.ceil(
          fc.avgDailyDemand * (effectiveLeadTime + med.safetyStockDays + 7)
        );
        if (fc.currentStock < neededForHorizon) {
          netDeficitBeforeTransfers += neededForHorizon - fc.currentStock;
          if (fc.daysOfCover < 15) {
            affectedFacilityIds.push(fc.facilityId);
          }
        }
        if (fc.daysOfCover < earliestStockoutDays) {
          earliestStockoutDays = fc.daysOfCover;
        }
      }

      const activeTransfers = proposals.filter(
        (p) => p.medicineId === med.id && p.status !== 'REJECTED'
      );
      const coveredByRedistributionUnits = activeTransfers.reduce(
        (sum, p) => sum + p.quantity,
        0
      );

      const uncoveredShortfallUnits = Math.max(
        0,
        netDeficitBeforeTransfers - coveredByRedistributionUnits - inTransitUnits
      );

      // Economic Order Quantity (EOQ)
      const annualDemand = Math.max(1, avgNetworkDailyDemand * 365);
      const holdingCostPerUnitYear = Math.max(
        0.5,
        med.unitCostInr * med.holdingCostRate
      );
      const eoqQuantity = Math.max(
        10,
        Math.ceil(
          Math.sqrt((2 * annualDemand * med.orderingCostInr) / holdingCostPerUnitYear)
        )
      );

      const netPosition = totalNetworkStock + inTransitUnits;
      const needsReorder =
        uncoveredShortfallUnits > 0 || netPosition <= reorderPointUnits;

      const rawRecommended = needsReorder
        ? Math.max(
            uncoveredShortfallUnits,
            Math.min(eoqQuantity, Math.ceil(avgNetworkDailyDemand * 30))
          )
        : 0;
      const recommendedOrderQty =
        rawRecommended > 0 ? Math.ceil(rawRecommended / 5) * 5 : 0;

      const orderOffsetDays = Math.max(
        0,
        Math.floor(earliestStockoutDays - effectiveLeadTime)
      );
      const orderByDate = addDays(referenceDate, orderOffsetDays);

      const priority: PurchaseRequest['priority'] =
        earliestStockoutDays < 5 || uncoveredShortfallUnits > avgNetworkDailyDemand * 7
          ? 'URGENT'
          : needsReorder && earliestStockoutDays < 12
            ? 'HIGH'
            : 'NORMAL';

      return {
        id: `PR-${String(idx + 1).padStart(3, '0')}`,
        medicineId: med.id,
        totalNetworkStock,
        inTransitUnits,
        avgNetworkDailyDemand,
        safetyStockUnits,
        reorderPointUnits,
        netDeficitBeforeTransfers,
        coveredByRedistributionUnits,
        uncoveredShortfallUnits,
        eoqQuantity,
        recommendedOrderQty,
        orderByDate,
        supplierLeadTimeDays: effectiveLeadTime,
        estimatedCostInr: Math.round(recommendedOrderQty * med.unitCostInr),
        priority,
        affectedFacilityIds,
        status: 'RECOMMENDED' as const,
      };
    })
    .sort((a, b) => {
      const rank = { URGENT: 0, HIGH: 1, NORMAL: 2 };
      return rank[a.priority] - rank[b.priority] || b.uncoveredShortfallUnits - a.uncoveredShortfallUnits;
    });
}
