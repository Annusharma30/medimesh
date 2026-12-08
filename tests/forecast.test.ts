import { describe, it, expect } from 'vitest';
import { computeForecast, classifyRisk, DEFAULT_SIMULATION_PARAMS } from '@/lib/forecast';
import { PATNA_FACILITIES, PATNA_MEDICINES, PATNA_REFERENCE_DATE } from '@/data/seed';
import { ConsumptionRecord } from '@/types';
import { addDays } from '@/lib/utils';

describe('Forecasting Engine', () => {
  const facility = PATNA_FACILITIES[7]; // PHC Danapur
  const medicine = PATNA_MEDICINES[0]; // Paracetamol

  const buildHistory = (dailyQty: number, days = 90): ConsumptionRecord[] =>
    Array.from({ length: days }, (_, idx) => ({
      date: addDays(PATNA_REFERENCE_DATE, -(days - 1 - idx)),
      facilityId: facility.id,
      medicineId: medicine.id,
      quantity: dailyQty,
    }));

  it('classifies risk tiers accurately', () => {
    expect(classifyRisk(2.5)).toBe('CRITICAL');
    expect(classifyRisk(4.9)).toBe('CRITICAL');
    expect(classifyRisk(5.0)).toBe('HIGH');
    expect(classifyRisk(9.9)).toBe('HIGH');
    expect(classifyRisk(10.0)).toBe('WATCH');
    expect(classifyRisk(19.9)).toBe('WATCH');
    expect(classifyRisk(20.0)).toBe('SAFE');
  });

  it('computes days of cover, P10<=predicted<=P90, and stock depletion', () => {
    const history = buildHistory(10, 90);
    const fc = computeForecast({
      facility,
      medicine,
      currentStock: 40,
      history,
      referenceDate: PATNA_REFERENCE_DATE,
      simParams: DEFAULT_SIMULATION_PARAMS,
    });

    expect(fc.daysOfCover).toBeGreaterThan(3.0);
    expect(fc.daysOfCover).toBeLessThan(5.0);
    expect(fc.riskLevel).toBe('CRITICAL');
    expect(fc.dailyForecast).toHaveLength(30);

    for (const pt of fc.dailyForecast) {
      expect(pt.p10).toBeLessThanOrEqual(pt.predicted);
      expect(pt.predicted).toBeLessThanOrEqual(pt.p90);
    }
    expect(fc.dailyForecast[10].projectedStock).toBe(0);
  });

  it('responds to What-If demand surge multiplier', () => {
    const history = buildHistory(10, 60);
    const baseFc = computeForecast({
      facility,
      medicine,
      currentStock: 100,
      history,
      referenceDate: PATNA_REFERENCE_DATE,
      simParams: DEFAULT_SIMULATION_PARAMS,
    });
    const surgedFc = computeForecast({
      facility,
      medicine,
      currentStock: 100,
      history,
      referenceDate: PATNA_REFERENCE_DATE,
      simParams: { ...DEFAULT_SIMULATION_PARAMS, demandSurgePct: 50 },
    });

    expect(surgedFc.avgDailyDemand).toBeGreaterThan(baseFc.avgDailyDemand * 1.35);
    expect(surgedFc.daysOfCover).toBeLessThan(baseFc.daysOfCover);
  });
});
