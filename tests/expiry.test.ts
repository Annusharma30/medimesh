import { describe, it, expect } from 'vitest';
import { evaluateBatchExpiry } from '@/lib/expiry';
import { computeForecast, DEFAULT_SIMULATION_PARAMS } from '@/lib/forecast';
import { PATNA_FACILITIES, PATNA_MEDICINES, PATNA_REFERENCE_DATE } from '@/data/seed';
import { Batch, ConsumptionRecord } from '@/types';
import { addDays } from '@/lib/utils';

describe('FEFO Expiry Engine', () => {
  const facility = PATNA_FACILITIES[2];
  const medicine = PATNA_MEDICINES[2]; // ORS

  const history: ConsumptionRecord[] = Array.from({ length: 60 }, (_, i) => ({
    date: addDays(PATNA_REFERENCE_DATE, -(59 - i)),
    facilityId: facility.id,
    medicineId: medicine.id,
    quantity: 5,
  }));

  const forecast = computeForecast({
    facility,
    medicine,
    currentStock: 200,
    history,
    referenceDate: PATNA_REFERENCE_DATE,
    simParams: DEFAULT_SIMULATION_PARAMS,
  });

  it('sorts batches by FEFO and predicts expected-to-expire-unused accurately', () => {
    const batches: Batch[] = [
      {
        id: 'b-late',
        batchNo: 'LATE-02',
        facilityId: facility.id,
        medicineId: medicine.id,
        quantity: 100,
        expiryDate: addDays(PATNA_REFERENCE_DATE, 180),
        manufacturedDate: addDays(PATNA_REFERENCE_DATE, -90),
        receivedDate: addDays(PATNA_REFERENCE_DATE, -5),
        unitCostInr: 10,
      },
      {
        id: 'b-soon',
        batchNo: 'SOON-01',
        facilityId: facility.id,
        medicineId: medicine.id,
        quantity: 100,
        expiryDate: addDays(PATNA_REFERENCE_DATE, 10),
        manufacturedDate: addDays(PATNA_REFERENCE_DATE, -350),
        receivedDate: addDays(PATNA_REFERENCE_DATE, -40),
        unitCostInr: 10,
      },
    ];

    const items = evaluateBatchExpiry({
      batches,
      forecast,
      referenceDate: PATNA_REFERENCE_DATE,
    });

    // FEFO puts SOON-01 first
    expect(items[0].batchNo).toBe('SOON-01');
    expect(items[0].fefoRank).toBe(1);
    // Demand ~5/day over 10 days = ~50 consumed, ~50 unused
    expect(items[0].expectedConsumedBeforeExpiry).toBeGreaterThanOrEqual(45);
    expect(items[0].expectedConsumedBeforeExpiry).toBeLessThanOrEqual(55);
    expect(items[0].expectedToExpireUnused).toBeGreaterThanOrEqual(45);
    expect(items[0].wastageValueInr).toBe(items[0].expectedToExpireUnused * 10);
    expect(items[0].recommendedAction).toBe('TRANSFER_OUT');

    // Second batch lasts 180 days -> completely consumed
    expect(items[1].batchNo).toBe('LATE-02');
    expect(items[1].expectedToExpireUnused).toBe(0);
  });
});
