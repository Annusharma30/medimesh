import { describe, it, expect } from 'vitest';
import { computeProcurementPlan } from '@/lib/procurement';
import { PATNA_FACILITIES, PATNA_MEDICINES, PATNA_REFERENCE_DATE } from '@/data/seed';
import { DEFAULT_SIMULATION_PARAMS } from '@/lib/forecast';
import { Forecast } from '@/types';

describe('Procurement Planner (ROP & EOQ)', () => {
  it('computes reorder point, EOQ, and uncovered shortfall after transfers', () => {
    const med = PATNA_MEDICINES[0]; // Paracetamol: leadTime=5, safetyStockDays=6
    const forecasts: Forecast[] = [
      {
        facilityId: PATNA_FACILITIES[1].id,
        medicineId: med.id,
        currentStock: 50,
        safetyStock: 60,
        reorderPoint: 110,
        avgDailyDemand: 10,
        recent7DayAvg: 10,
        baselineAvg: 10,
        daysOfCover: 5,
        hoursRemaining: 120,
        projectedStockoutDate: PATNA_REFERENCE_DATE,
        riskLevel: 'HIGH',
        trendPct: 0,
        seasonalityPct: 0,
        surgePct: 0,
        confidence: 90,
        dailyForecast: [],
        drivers: [],
      },
    ];

    const plan = computeProcurementPlan({
      medicines: [med],
      forecasts,
      proposals: [],
      inTransitByMedicine: { [med.id]: 0 },
      referenceDate: PATNA_REFERENCE_DATE,
      simParams: DEFAULT_SIMULATION_PARAMS,
    });

    expect(plan).toHaveLength(1);
    const pr = plan[0];
    // lead time demand (5*10=50) + safety stock (>=60) => ROP > 100
    expect(pr.reorderPointUnits).toBeGreaterThan(105);
    expect(pr.uncoveredShortfallUnits).toBeGreaterThan(0);
    expect(pr.eoqQuantity).toBeGreaterThan(0);
    expect(pr.recommendedOrderQty).toBeGreaterThanOrEqual(pr.uncoveredShortfallUnits);
    expect(pr.priority).toBe('URGENT');
  });
});
