import {
  Batch,
  ConsumptionRecord,
  Facility,
  Medicine,
  NetworkDataset,
} from '@/types';
import { addDays } from '@/lib/utils';
import { createSeededRng, seededGaussian } from './prng';
import { PATNA_REFERENCE_DATE } from './patnaData';

/**
 * Exact "Judge Demo Scenario" from the brief:
 * Facilities A / B / C across Medicines X / Y / Z:
 *   Facility A: X = 5,   Y = 80, Z = 20
 *   Facility B: X = 100, Y = 10, Z = 15
 *   Facility C: X = 20,  Y = 15, Z = 120
 *
 * Calibrated so:
 * - Facility A runs out of Medicine X in ~4 days (4d 4h)
 * - Facility B has surplus of Medicine X (100 units) with a near-expiry batch at risk
 * - System proposes B -> A transfer for Medicine X, A -> B/C for Medicine Y, C -> A/B for Medicine Z
 */
export const JUDGE_FACILITIES: Facility[] = [
  {
    id: 'fac-a',
    name: 'Facility A (PHC Danapur West)',
    shortName: 'Facility A',
    type: 'PHC',
    block: 'Danapur',
    lat: 25.6362,
    lng: 85.0442,
    populationServed: 120000,
    coldChainCapacityUnits: 500,
    bedCount: 20,
    contactOfficer: 'Dr. Kavita Sharma (Facility A)',
  },
  {
    id: 'fac-b',
    name: 'Facility B (SDH Phulwari Central)',
    shortName: 'Facility B',
    type: 'SDH',
    block: 'Phulwari Sharif',
    lat: 25.5745,
    lng: 85.0888,
    populationServed: 340000,
    coldChainCapacityUnits: 2000,
    bedCount: 100,
    contactOfficer: 'Dr. R. P. Verma (Facility B)',
  },
  {
    id: 'fac-c',
    name: 'Facility C (CHC Fatuha East)',
    shortName: 'Facility C',
    type: 'CHC',
    block: 'Fatuha',
    lat: 25.5078,
    lng: 85.3088,
    populationServed: 210000,
    coldChainCapacityUnits: 1500,
    bedCount: 45,
    contactOfficer: 'Dr. Sanjay Mishra (Facility C)',
  },
];

export const JUDGE_MEDICINES: Medicine[] = [
  {
    id: 'med-x',
    name: 'Medicine X (Essential Oral)',
    genericName: 'Paracetamol / Amoxicillin Eq.',
    category: 'Essential Acute',
    unit: 'packs',
    unitCostInr: 45,
    coldChainRequired: false,
    leadTimeDays: 6,
    leadTimeStdDays: 1.5,
    safetyStockDays: 5,
    shelfLifeDays: 365,
    monsoonSensitive: true,
    orderingCostInr: 450,
    holdingCostRate: 0.18,
  },
  {
    id: 'med-y',
    name: 'Medicine Y (Rehydration Kit)',
    genericName: 'ORS + Zinc Co-Pack',
    category: 'Rehydration / GI',
    unit: 'kits',
    unitCostInr: 30,
    coldChainRequired: false,
    leadTimeDays: 5,
    leadTimeStdDays: 1.2,
    safetyStockDays: 5,
    shelfLifeDays: 365,
    monsoonSensitive: true,
    orderingCostInr: 350,
    holdingCostRate: 0.16,
  },
  {
    id: 'med-z',
    name: 'Medicine Z (Cold-Chain Vial)',
    genericName: 'Oxytocin / Insulin Cold-Chain',
    category: 'Cold-Chain Critical',
    unit: 'vials',
    unitCostInr: 140,
    coldChainRequired: true,
    leadTimeDays: 8,
    leadTimeStdDays: 2.0,
    safetyStockDays: 6,
    shelfLifeDays: 270,
    monsoonSensitive: false,
    orderingCostInr: 950,
    holdingCostRate: 0.24,
  },
];

// Stock matrix: A=5/80/20, B=100/10/15, C=20/15/120
const STOCK_MATRIX: Record<string, Record<string, number>> = {
  'fac-a': { 'med-x': 5, 'med-y': 80, 'med-z': 20 },
  'fac-b': { 'med-x': 100, 'med-y': 10, 'med-z': 15 },
  'fac-c': { 'med-x': 20, 'med-y': 15, 'med-z': 120 },
};

// Calibrated daily demand rates so A runs out of X in ~4.1 days (5 / 1.2 ≈ 4.17d)
// and B has surplus X with part of it expiring soon
const DAILY_DEMAND_MATRIX: Record<string, Record<string, number>> = {
  'fac-a': { 'med-x': 1.2, 'med-y': 2.2, 'med-z': 2.8 },
  'fac-b': { 'med-x': 2.0, 'med-y': 2.6, 'med-z': 3.4 },
  'fac-c': { 'med-x': 2.3, 'med-y': 2.5, 'med-z': 2.4 },
};

export function generateJudgeDemoDataset(seed = 424242): NetworkDataset {
  const rng = createSeededRng(seed);
  const refDate = PATNA_REFERENCE_DATE;
  const totalHistoryDays = 365;
  const consumptionHistory: ConsumptionRecord[] = [];
  const batches: Batch[] = [];

  for (const fac of JUDGE_FACILITIES) {
    for (const med of JUDGE_MEDICINES) {
      const targetDaily = DAILY_DEMAND_MATRIX[fac.id][med.id];
      const stock = STOCK_MATRIX[fac.id][med.id];

      for (let d = totalHistoryDays - 1; d >= 0; d--) {
        const date = addDays(refDate, -d);
        const dateObj = new Date(`${date}T00:00:00Z`);
        const month = dateObj.getUTCMonth();
        const dayOfWeek = dateObj.getUTCDay();

        const monsoonBoost =
          med.monsoonSensitive && month >= 5 && month <= 8 ? 1.22 : 1.0;
        const weekdayFactor = dayOfWeek === 0 ? 0.78 : 1.04;
        // Slight recent upward trend on A|X to justify urgency
        const recentTrend =
          fac.id === 'fac-a' && med.id === 'med-x' && d < 14 ? 1.12 : 1.0;
        const noise = Math.max(0.75, seededGaussian(rng, 1, 0.08));

        const qty = Math.max(
          1,
          Math.round(targetDaily * monsoonBoost * weekdayFactor * recentTrend * noise * 10) / 10
        );

        consumptionHistory.push({
          date,
          facilityId: fac.id,
          medicineId: med.id,
          quantity: qty,
          isOutbreakSpike: fac.id === 'fac-a' && med.id === 'med-x' && d < 5,
        });
      }

      // Build batches matching exact STOCK_MATRIX quantities
      if (fac.id === 'fac-b' && med.id === 'med-x') {
        // 100 units total: 55 units expiring in 20 days (B uses ~2/day -> ~15 units at expiry risk!), 45 fresh
        batches.push({
          id: 'batch-b-x-exp',
          batchNo: 'BX-2026-EXP',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 55,
          expiryDate: addDays(refDate, 20),
          manufacturedDate: addDays(refDate, -345),
          receivedDate: addDays(refDate, -60),
          unitCostInr: med.unitCostInr,
        });
        batches.push({
          id: 'batch-b-x-fresh',
          batchNo: 'BX-2026-NEW',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 45,
          expiryDate: addDays(refDate, 220),
          manufacturedDate: addDays(refDate, -145),
          receivedDate: addDays(refDate, -15),
          unitCostInr: med.unitCostInr,
        });
      } else if (fac.id === 'fac-a' && med.id === 'med-y') {
        // 80 units total: 42 near-expiry in 16 days, 38 fresh
        batches.push({
          id: 'batch-a-y-exp',
          batchNo: 'AY-2026-EXP',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 42,
          expiryDate: addDays(refDate, 16),
          manufacturedDate: addDays(refDate, -349),
          receivedDate: addDays(refDate, -55),
          unitCostInr: med.unitCostInr,
        });
        batches.push({
          id: 'batch-a-y-fresh',
          batchNo: 'AY-2026-NEW',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 38,
          expiryDate: addDays(refDate, 210),
          manufacturedDate: addDays(refDate, -155),
          receivedDate: addDays(refDate, -12),
          unitCostInr: med.unitCostInr,
        });
      } else if (fac.id === 'fac-c' && med.id === 'med-z') {
        // 120 units total: 65 near-expiry in 22 days, 55 fresh
        batches.push({
          id: 'batch-c-z-exp',
          batchNo: 'CZ-2026-EXP',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 65,
          expiryDate: addDays(refDate, 22),
          manufacturedDate: addDays(refDate, -248),
          receivedDate: addDays(refDate, -48),
          unitCostInr: med.unitCostInr,
        });
        batches.push({
          id: 'batch-c-z-fresh',
          batchNo: 'CZ-2026-NEW',
          facilityId: fac.id,
          medicineId: med.id,
          quantity: 55,
          expiryDate: addDays(refDate, 180),
          manufacturedDate: addDays(refDate, -90),
          receivedDate: addDays(refDate, -10),
          unitCostInr: med.unitCostInr,
        });
      } else {
        batches.push({
          id: `batch-${fac.id}-${med.id}-1`,
          batchNo: `${fac.shortName.slice(-1)}${med.id.slice(-1).toUpperCase()}-2026-01`,
          facilityId: fac.id,
          medicineId: med.id,
          quantity: stock,
          expiryDate: addDays(refDate, 160),
          manufacturedDate: addDays(refDate, -120),
          receivedDate: addDays(refDate, -14),
          unitCostInr: med.unitCostInr,
        });
      }
    }
  }

  return {
    mode: 'JUDGE_DEMO',
    referenceDate: refDate,
    facilities: JUDGE_FACILITIES,
    medicines: JUDGE_MEDICINES,
    batches,
    consumptionHistory,
    inTransitByMedicine: {
      'med-x': 0,
      'med-y': 0,
      'med-z': 0,
    },
  };
}
