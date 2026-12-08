import {
  Batch,
  ConsumptionRecord,
  Facility,
  Medicine,
  NetworkDataset,
} from '@/types';
import { addDays } from '@/lib/utils';
import { createSeededRng, seededGaussian } from './prng';

export const PATNA_REFERENCE_DATE = '2026-12-06';

export const PATNA_FACILITIES: Facility[] = [
  {
    id: 'fac-cms-patna',
    name: 'Central Medical Store Patna',
    shortName: 'CMS Patna',
    type: 'WAREHOUSE',
    block: 'Patna Sadar',
    lat: 25.6093,
    lng: 85.1376,
    populationServed: 6200000,
    coldChainCapacityUnits: 25000,
    bedCount: 0,
    contactOfficer: 'Dr. R. K. Sinha (CMS Nodal)',
  },
  {
    id: 'fac-dh-patna',
    name: 'District Hospital Gardanibagh',
    shortName: 'DH Patna',
    type: 'DH',
    block: 'Patna Sadar',
    lat: 25.6012,
    lng: 85.1078,
    populationServed: 1200000,
    coldChainCapacityUnits: 8000,
    bedCount: 320,
    contactOfficer: 'Dr. Ananya Verma',
  },
  {
    id: 'fac-sdh-danapur',
    name: 'SDH Danapur',
    shortName: 'SDH Danapur',
    type: 'SDH',
    block: 'Danapur',
    lat: 25.6368,
    lng: 85.0467,
    populationServed: 480000,
    coldChainCapacityUnits: 3500,
    bedCount: 120,
    contactOfficer: 'Dr. Vivek Kumar',
  },
  {
    id: 'fac-sdh-barh',
    name: 'SDH Barh',
    shortName: 'SDH Barh',
    type: 'SDH',
    block: 'Barh',
    lat: 25.4792,
    lng: 85.7098,
    populationServed: 420000,
    coldChainCapacityUnits: 3200,
    bedCount: 100,
    contactOfficer: 'Dr. Meera Jha',
  },
  {
    id: 'fac-chc-phulwari',
    name: 'CHC Phulwari Sharif',
    shortName: 'CHC Phulwari',
    type: 'CHC',
    block: 'Phulwari Sharif',
    lat: 25.5742,
    lng: 85.0875,
    populationServed: 290000,
    coldChainCapacityUnits: 1800,
    bedCount: 50,
    contactOfficer: 'Dr. Imran Alam',
  },
  {
    id: 'fac-chc-masaurhi',
    name: 'CHC Masaurhi',
    shortName: 'CHC Masaurhi',
    type: 'CHC',
    block: 'Masaurhi',
    lat: 25.3496,
    lng: 85.0267,
    populationServed: 250000,
    coldChainCapacityUnits: 1600,
    bedCount: 40,
    contactOfficer: 'Dr. Sunita Kumari',
  },
  {
    id: 'fac-chc-bikram',
    name: 'CHC Bikram',
    shortName: 'CHC Bikram',
    type: 'CHC',
    block: 'Bikram',
    lat: 25.4628,
    lng: 84.8573,
    populationServed: 210000,
    coldChainCapacityUnits: 1400,
    bedCount: 30,
    contactOfficer: 'Dr. Rajeshwar Prasad',
  },
  {
    id: 'fac-phc-danapur',
    name: 'PHC Danapur Rural',
    shortName: 'PHC Danapur',
    type: 'PHC',
    block: 'Danapur',
    lat: 25.6542,
    lng: 84.9964,
    populationServed: 115000,
    coldChainCapacityUnits: 700,
    bedCount: 16,
    contactOfficer: 'P. K. Mishra (Pharmacist)',
  },
  {
    id: 'fac-phc-bihta',
    name: 'PHC Bihta',
    shortName: 'PHC Bihta',
    type: 'PHC',
    block: 'Bihta',
    lat: 25.5546,
    lng: 84.8725,
    populationServed: 135000,
    coldChainCapacityUnits: 800,
    bedCount: 18,
    contactOfficer: 'S. N. Tiwari (Pharmacist)',
  },
  {
    id: 'fac-phc-fatuha',
    name: 'PHC Fatuha',
    shortName: 'PHC Fatuha',
    type: 'PHC',
    block: 'Fatuha',
    lat: 25.5078,
    lng: 85.3088,
    populationServed: 125000,
    coldChainCapacityUnits: 750,
    bedCount: 16,
    contactOfficer: 'Neha Singh (Pharmacist)',
  },
  {
    id: 'fac-phc-bakhtiyarpur',
    name: 'PHC Bakhtiyarpur',
    shortName: 'PHC Bakhtiyarpur',
    type: 'PHC',
    block: 'Bakhtiyarpur',
    lat: 25.4651,
    lng: 85.5335,
    populationServed: 140000,
    coldChainCapacityUnits: 800,
    bedCount: 18,
    contactOfficer: 'Alok Ranjan (Pharmacist)',
  },
];

export const PATNA_MEDICINES: Medicine[] = [
  {
    id: 'med-paracetamol',
    name: 'Paracetamol 500mg',
    genericName: 'Acetaminophen',
    category: 'Antipyretic / Analgesic',
    unit: 'strips (10 tabs)',
    unitCostInr: 14,
    coldChainRequired: false,
    leadTimeDays: 5,
    leadTimeStdDays: 1.5,
    safetyStockDays: 6,
    shelfLifeDays: 730,
    monsoonSensitive: true,
    orderingCostInr: 450,
    holdingCostRate: 0.18,
  },
  {
    id: 'med-amoxicillin',
    name: 'Amoxicillin 250mg',
    genericName: 'Amoxicillin Trihydrate',
    category: 'Antibiotic',
    unit: 'strips (10 caps)',
    unitCostInr: 38,
    coldChainRequired: false,
    leadTimeDays: 7,
    leadTimeStdDays: 2.0,
    safetyStockDays: 6,
    shelfLifeDays: 540,
    monsoonSensitive: true,
    orderingCostInr: 600,
    holdingCostRate: 0.2,
  },
  {
    id: 'med-ors',
    name: 'ORS Sachets',
    genericName: 'Oral Rehydration Salts WHO',
    category: 'Rehydration / GI',
    unit: 'sachets',
    unitCostInr: 6,
    coldChainRequired: false,
    leadTimeDays: 4,
    leadTimeStdDays: 1.2,
    safetyStockDays: 7,
    shelfLifeDays: 540,
    monsoonSensitive: true,
    orderingCostInr: 350,
    holdingCostRate: 0.15,
  },
  {
    id: 'med-metformin',
    name: 'Metformin 500mg',
    genericName: 'Metformin HCl',
    category: 'Antidiabetic (Chronic)',
    unit: 'strips (10 tabs)',
    unitCostInr: 18,
    coldChainRequired: false,
    leadTimeDays: 6,
    leadTimeStdDays: 1.5,
    safetyStockDays: 7,
    shelfLifeDays: 730,
    monsoonSensitive: false,
    orderingCostInr: 450,
    holdingCostRate: 0.18,
  },
  {
    id: 'med-insulin',
    name: 'Insulin Vials',
    genericName: 'Human Regular Insulin 40IU/ml',
    category: 'Endocrine (Cold Chain)',
    unit: 'vials (10ml)',
    unitCostInr: 145,
    coldChainRequired: true,
    leadTimeDays: 9,
    leadTimeStdDays: 2.5,
    safetyStockDays: 8,
    shelfLifeDays: 365,
    monsoonSensitive: false,
    orderingCostInr: 1100,
    holdingCostRate: 0.25,
  },
  {
    id: 'med-oxytocin',
    name: 'Oxytocin',
    genericName: 'Oxytocin 5IU/ml',
    category: 'Maternal Health (Cold Chain)',
    unit: 'ampoules',
    unitCostInr: 28,
    coldChainRequired: true,
    leadTimeDays: 8,
    leadTimeStdDays: 2.2,
    safetyStockDays: 8,
    shelfLifeDays: 365,
    monsoonSensitive: false,
    orderingCostInr: 950,
    holdingCostRate: 0.24,
  },
  {
    id: 'med-azithromycin',
    name: 'Azithromycin',
    genericName: 'Azithromycin 500mg',
    category: 'Antibiotic',
    unit: 'strips (5 tabs)',
    unitCostInr: 68,
    coldChainRequired: false,
    leadTimeDays: 7,
    leadTimeStdDays: 1.8,
    safetyStockDays: 6,
    shelfLifeDays: 540,
    monsoonSensitive: true,
    orderingCostInr: 600,
    holdingCostRate: 0.2,
  },
  {
    id: 'med-atorvastatin',
    name: 'Atorvastatin',
    genericName: 'Atorvastatin 10mg',
    category: 'Cardiovascular (Chronic)',
    unit: 'strips (10 tabs)',
    unitCostInr: 32,
    coldChainRequired: false,
    leadTimeDays: 6,
    leadTimeStdDays: 1.5,
    safetyStockDays: 7,
    shelfLifeDays: 730,
    monsoonSensitive: false,
    orderingCostInr: 500,
    holdingCostRate: 0.18,
  },
  {
    id: 'med-salbutamol',
    name: 'Salbutamol Inhaler',
    genericName: 'Salbutamol 100mcg MDI',
    category: 'Respiratory',
    unit: 'inhalers',
    unitCostInr: 115,
    coldChainRequired: false,
    leadTimeDays: 8,
    leadTimeStdDays: 2.0,
    safetyStockDays: 7,
    shelfLifeDays: 540,
    monsoonSensitive: false,
    orderingCostInr: 700,
    holdingCostRate: 0.2,
  },
  {
    id: 'med-tetanus',
    name: 'Tetanus Vaccine',
    genericName: 'Tetanus Toxoid (TT) Adsorbed',
    category: 'Immunization (Cold Chain)',
    unit: 'vials (10 dose)',
    unitCostInr: 62,
    coldChainRequired: true,
    leadTimeDays: 10,
    leadTimeStdDays: 2.5,
    safetyStockDays: 8,
    shelfLifeDays: 365,
    monsoonSensitive: true,
    orderingCostInr: 1000,
    holdingCostRate: 0.24,
  },
  {
    id: 'med-iv-saline',
    name: 'IV Normal Saline',
    genericName: 'Sodium Chloride 0.9% 500ml',
    category: 'IV Fluids / Emergency',
    unit: 'bottles (500ml)',
    unitCostInr: 34,
    coldChainRequired: false,
    leadTimeDays: 5,
    leadTimeStdDays: 1.5,
    safetyStockDays: 6,
    shelfLifeDays: 540,
    monsoonSensitive: true,
    orderingCostInr: 550,
    holdingCostRate: 0.2,
  },
  {
    id: 'med-amlodipine',
    name: 'Amlodipine',
    genericName: 'Amlodipine Besylate 5mg',
    category: 'Cardiovascular (Chronic)',
    unit: 'strips (10 tabs)',
    unitCostInr: 16,
    coldChainRequired: false,
    leadTimeDays: 6,
    leadTimeStdDays: 1.4,
    safetyStockDays: 7,
    shelfLifeDays: 730,
    monsoonSensitive: false,
    orderingCostInr: 450,
    holdingCostRate: 0.18,
  },
];

const FACILITY_SCALE: Record<Facility['type'], number> = {
  WAREHOUSE: 0.15, // CMS dispatches rather than outpatient dispensing; slight direct issue
  DH: 3.4,
  SDH: 1.9,
  CHC: 1.25,
  PHC: 0.72,
};

const MEDICINE_BASE_DAILY: Record<string, number> = {
  'med-paracetamol': 28,
  'med-amoxicillin': 15,
  'med-ors': 32,
  'med-metformin': 18,
  'med-insulin': 5.5,
  'med-oxytocin': 6.0,
  'med-azithromycin': 11,
  'med-atorvastatin': 13,
  'med-salbutamol': 5.2,
  'med-tetanus': 4.8,
  'med-iv-saline': 16,
  'med-amlodipine': 17,
};

interface ScenarioOverride {
  daysOfCoverTarget: number;
  nearExpiryFraction?: number;
  nearExpiryDays?: number;
  recentSurgeMultiplier?: number;
}

/**
 * Curated realistic imbalances on Patna District so that the network naturally
 * exhibits critical stockouts, surplus + expiring batches, cold-chain transfers,
 * and procurement gaps without touching any fake/hardcoded outputs.
 */
const STOCK_PROFILES: Record<string, ScenarioOverride> = {
  // Critical alerts (<5 days)
  'fac-phc-danapur|med-oxytocin': { daysOfCoverTarget: 2.1, recentSurgeMultiplier: 1.45 },
  'fac-phc-bihta|med-ors': { daysOfCoverTarget: 3.1, recentSurgeMultiplier: 1.55 },
  'fac-chc-masaurhi|med-insulin': { daysOfCoverTarget: 3.8, recentSurgeMultiplier: 1.25 },
  'fac-phc-fatuha|med-amoxicillin': { daysOfCoverTarget: 4.2, recentSurgeMultiplier: 1.35 },
  'fac-chc-bikram|med-iv-saline': { daysOfCoverTarget: 4.4, recentSurgeMultiplier: 1.3 },
  'fac-phc-bakhtiyarpur|med-tetanus': { daysOfCoverTarget: 3.9, recentSurgeMultiplier: 1.2 },

  // High alerts (5-10 days)
  'fac-sdh-barh|med-paracetamol': { daysOfCoverTarget: 6.8, recentSurgeMultiplier: 1.28 },
  'fac-phc-danapur|med-paracetamol': { daysOfCoverTarget: 7.4, recentSurgeMultiplier: 1.22 },
  'fac-chc-phulwari|med-azithromycin': { daysOfCoverTarget: 7.9, recentSurgeMultiplier: 1.2 },
  'fac-phc-bihta|med-salbutamol': { daysOfCoverTarget: 8.5, recentSurgeMultiplier: 1.15 },
  'fac-sdh-danapur|med-metformin': { daysOfCoverTarget: 8.8 },
  'fac-phc-fatuha|med-amlodipine': { daysOfCoverTarget: 9.2 },

  // Watch (10-19 days)
  'fac-dh-patna|med-oxytocin': { daysOfCoverTarget: 13.5 },
  'fac-chc-masaurhi|med-ors': { daysOfCoverTarget: 14.0 },
  'fac-sdh-barh|med-atorvastatin': { daysOfCoverTarget: 15.5 },
  'fac-chc-bikram|med-paracetamol': { daysOfCoverTarget: 16.2 },

  // Surplus donors + expiring batches so redistribution rescues wastage
  'fac-sdh-danapur|med-oxytocin': {
    daysOfCoverTarget: 48,
    nearExpiryFraction: 0.45,
    nearExpiryDays: 22,
  },
  'fac-dh-patna|med-ors': {
    daysOfCoverTarget: 46,
    nearExpiryFraction: 0.42,
    nearExpiryDays: 20,
  },
  'fac-sdh-danapur|med-insulin': {
    daysOfCoverTarget: 44,
    nearExpiryFraction: 0.4,
    nearExpiryDays: 24,
  },
  'fac-chc-phulwari|med-amoxicillin': {
    daysOfCoverTarget: 52,
    nearExpiryFraction: 0.5,
    nearExpiryDays: 19,
  },
  'fac-dh-patna|med-iv-saline': {
    daysOfCoverTarget: 45,
    nearExpiryFraction: 0.38,
    nearExpiryDays: 26,
  },
  'fac-sdh-danapur|med-tetanus': {
    daysOfCoverTarget: 42,
    nearExpiryFraction: 0.4,
    nearExpiryDays: 25,
  },
  'fac-dh-patna|med-paracetamol': {
    daysOfCoverTarget: 40,
    nearExpiryFraction: 0.35,
    nearExpiryDays: 28,
  },
  'fac-sdh-barh|med-azithromycin': {
    daysOfCoverTarget: 44,
    nearExpiryFraction: 0.45,
    nearExpiryDays: 21,
  },
  'fac-dh-patna|med-salbutamol': {
    daysOfCoverTarget: 38,
    nearExpiryFraction: 0.3,
    nearExpiryDays: 32,
  },
  'fac-chc-phulwari|med-metformin': {
    daysOfCoverTarget: 42,
    nearExpiryFraction: 0.35,
    nearExpiryDays: 29,
  },
};

export function generatePatnaDataset(seed = 20261206): NetworkDataset {
  const rng = createSeededRng(seed);
  const refDate = PATNA_REFERENCE_DATE;
  const totalHistoryDays = 365;
  const consumptionHistory: ConsumptionRecord[] = [];
  const batches: Batch[] = [];

  for (const facility of PATNA_FACILITIES) {
    const scale = FACILITY_SCALE[facility.type];

    for (const medicine of PATNA_MEDICINES) {
      const key = `${facility.id}|${medicine.id}`;
      const override = STOCK_PROFILES[key];
      const baseRate = (MEDICINE_BASE_DAILY[medicine.id] ?? 10) * scale;

      // Occasional outbreak window during the 12 months
      const outbreakStartDay = Math.floor(rng() * 310) + 20;
      const outbreakDuration = 7 + Math.floor(rng() * 6);

      let recent14Sum = 0;

      for (let d = totalHistoryDays - 1; d >= 0; d--) {
        const date = addDays(refDate, -d);
        const dateObj = new Date(`${date}T00:00:00Z`);
        const month = dateObj.getUTCMonth(); // 0..11
        const dayOfWeek = dateObj.getUTCDay(); // 0..6

        // Annual trend (+8% over 12 months)
        const progress = (totalHistoryDays - d) / totalHistoryDays;
        const trendFactor = 1 + 0.08 * progress;

        // Monsoon seasonality (June-Sept: months 5..8 peak in July/Aug, plus mild winter respiratory bump)
        let seasonalFactor = 1.0;
        if (medicine.monsoonSensitive) {
          if (month >= 5 && month <= 8) {
            const monsoonPeak = 1 - Math.abs(month - 6.5) / 2.5;
            seasonalFactor += 0.35 * Math.max(0.2, monsoonPeak);
          }
        } else if (medicine.id === 'med-salbutamol') {
          // Winter respiratory bump Nov-Jan
          if (month === 10 || month === 11 || month === 0) {
            seasonalFactor += 0.24;
          }
        }

        // Weekly clinic pattern: Mon-Sat busy, Sun lower OPD
        const weekdayFactor = dayOfWeek === 0 ? 0.62 : dayOfWeek === 1 ? 1.16 : 1.03;

        // Outbreak spike
        const dayIdx = totalHistoryDays - d;
        const isOutbreak =
          dayIdx >= outbreakStartDay && dayIdx < outbreakStartDay + outbreakDuration;
        const outbreakFactor = isOutbreak ? 1.48 : 1.0;

        // Recent surge for stressed facilities (last 14 days)
        const recentBoost =
          d < 14 && override?.recentSurgeMultiplier
            ? 1 + (override.recentSurgeMultiplier - 1) * ((14 - d) / 14)
            : 1.0;

        const noise = seededGaussian(rng, 1, 0.1);
        const rawQty =
          baseRate *
          trendFactor *
          seasonalFactor *
          weekdayFactor *
          outbreakFactor *
          recentBoost *
          Math.max(0.55, noise);

        const quantity = Math.max(1, Math.round(rawQty));
        if (d < 14) recent14Sum += quantity;

        consumptionHistory.push({
          date,
          facilityId: facility.id,
          medicineId: medicine.id,
          quantity,
          isOutbreakSpike: isOutbreak || recentBoost > 1.2,
        });
      }

      const recentAvg = Math.max(1, recent14Sum / 14);
      const defaultDaysCover =
        facility.type === 'WAREHOUSE'
          ? 34 + rng() * 18
          : 21 + rng() * 16;
      const targetDays = override?.daysOfCoverTarget ?? defaultDaysCover;
      const totalStock = Math.max(2, Math.round(recentAvg * targetDays));

      // Split stock into 2 batches (FEFO)
      const nearFrac = override?.nearExpiryFraction ?? (rng() < 0.25 ? 0.32 : 0.18);
      const nearQty = Math.max(1, Math.round(totalStock * nearFrac));
      const freshQty = Math.max(0, totalStock - nearQty);

      const nearExpiryDays =
        override?.nearExpiryDays ?? Math.round(45 + rng() * 60);
      const freshExpiryDays = Math.round(
        Math.min(medicine.shelfLifeDays, 180 + rng() * 240)
      );

      const batchPrefix = `${medicine.id.replace('med-', '').slice(0, 3).toUpperCase()}-${facility.shortName.replace(/\s+/g, '').slice(0, 4).toUpperCase()}`;

      batches.push({
        id: `batch-${facility.id}-${medicine.id}-1`,
        batchNo: `${batchPrefix}-A1`,
        facilityId: facility.id,
        medicineId: medicine.id,
        quantity: nearQty,
        expiryDate: addDays(refDate, nearExpiryDays),
        manufacturedDate: addDays(refDate, -(medicine.shelfLifeDays - nearExpiryDays)),
        receivedDate: addDays(refDate, -42),
        unitCostInr: medicine.unitCostInr,
      });

      if (freshQty > 0) {
        batches.push({
          id: `batch-${facility.id}-${medicine.id}-2`,
          batchNo: `${batchPrefix}-B2`,
          facilityId: facility.id,
          medicineId: medicine.id,
          quantity: freshQty,
          expiryDate: addDays(refDate, freshExpiryDays),
          manufacturedDate: addDays(refDate, -(medicine.shelfLifeDays - freshExpiryDays)),
          receivedDate: addDays(refDate, -10),
          unitCostInr: medicine.unitCostInr,
        });
      }
    }
  }

  return {
    mode: 'PATNA_DISTRICT',
    referenceDate: refDate,
    facilities: PATNA_FACILITIES,
    medicines: PATNA_MEDICINES,
    batches,
    consumptionHistory,
    inTransitByMedicine: {
      'med-paracetamol': 180,
      'med-ors': 220,
      'med-insulin': 15,
      'med-oxytocin': 10,
      'med-amoxicillin': 90,
    },
  };
}
