import {
  ConsumptionRecord,
  DailyForecastPoint,
  Facility,
  FeatureContribution,
  Forecast,
  Medicine,
  RiskLevel,
  SimulationParams,
} from '@/types';
import { addDays } from '@/lib/utils';

export const DEFAULT_SIMULATION_PARAMS: SimulationParams = {
  demandSurgePct: 0,
  supplierDelayDays: 0,
  outageFacilityId: null,
  outbreakBlock: null,
  timeMachineDays: 0,
  applyRecommendations: false,
};

export function classifyRisk(daysOfCover: number): RiskLevel {
  if (daysOfCover < 5) return 'CRITICAL';
  if (daysOfCover < 10) return 'HIGH';
  if (daysOfCover < 20) return 'WATCH';
  return 'SAFE';
}

/**
 * Computes a 30-day Holt-Winters seasonal forecast (7-day weekly seasonality)
 * with recent momentum adjustment, P10/P90 uncertainty bands, Stockout Clock,
 * and plain-language feature-contribution drivers.
 */
export function computeForecast(params: {
  facility: Facility;
  medicine: Medicine;
  currentStock: number;
  history: ConsumptionRecord[];
  referenceDate: string;
  simParams?: SimulationParams;
}): Forecast {
  const {
    facility,
    medicine,
    currentStock,
    history,
    referenceDate,
    simParams = DEFAULT_SIMULATION_PARAMS,
  } = params;

  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const series = sorted.map((r) => r.quantity);
  const n = series.length;

  // Fallback for very sparse histories
  if (n < 14) {
    const fallbackAvg =
      n > 0 ? series.reduce((sum, v) => sum + v, 0) / n : 1.0;
    return buildForecastFromRate({
      facility,
      medicine,
      currentStock,
      baseLevel: fallbackAvg,
      trendPerDay: 0,
      seasonal: [1, 1, 1, 1, 1, 1, 1],
      residualStd: fallbackAvg * 0.15,
      recent7Avg: fallbackAvg,
      baselineAvg: fallbackAvg,
      referenceDate,
      simParams,
      lastDate: sorted[n - 1]?.date ?? referenceDate,
    });
  }

  // Use up to 120 most recent days for responsive Holt-Winters fit
  const windowSeries = series.slice(-120);
  const m = windowSeries.length;
  const seasonLen = 7;

  // Initialize weekly seasonal indices from first 2 weeks
  const initialWeeks = Math.min(4, Math.floor(m / seasonLen));
  const seasonal = new Array(seasonLen).fill(1);
  if (initialWeeks >= 1) {
    const firstSlice = windowSeries.slice(0, initialWeeks * seasonLen);
    const overallMean =
      firstSlice.reduce((s, v) => s + v, 0) / firstSlice.length || 1;
    for (let k = 0; k < seasonLen; k++) {
      let sum = 0;
      for (let w = 0; w < initialWeeks; w++) {
        sum += firstSlice[w * seasonLen + k];
      }
      seasonal[k] = Math.max(0.5, Math.min(1.6, sum / initialWeeks / overallMean));
    }
    const sMean = seasonal.reduce((s, v) => s + v, 0) / seasonLen;
    for (let k = 0; k < seasonLen; k++) seasonal[k] /= sMean;
  }

  let level =
    windowSeries.slice(0, seasonLen).reduce((s, v) => s + v, 0) / seasonLen;
  let trend = 0;

  const alpha = 0.28;
  const beta = 0.08;
  const gamma = 0.18;

  const residuals: number[] = [];

  for (let t = 0; t < m; t++) {
    const sIdx = t % seasonLen;
    const prevSeasonal = seasonal[sIdx];
    const forecastOneStep = Math.max(0.1, (level + trend) * prevSeasonal);
    const actual = windowSeries[t];
    residuals.push(actual - forecastOneStep);

    const newLevel =
      alpha * (actual / Math.max(0.2, prevSeasonal)) +
      (1 - alpha) * (level + trend);
    const newTrend = beta * (newLevel - level) + (1 - beta) * trend;
    const newSeasonal =
      gamma * (actual / Math.max(0.2, newLevel)) + (1 - gamma) * prevSeasonal;

    level = Math.max(0.1, newLevel);
    trend = Math.max(-level * 0.05, Math.min(level * 0.05, newTrend));
    seasonal[sIdx] = Math.max(0.5, Math.min(1.6, newSeasonal));
  }

  // Normalize seasonal indices
  const sNorm = seasonal.reduce((s, v) => s + v, 0) / seasonLen || 1;
  for (let k = 0; k < seasonLen; k++) seasonal[k] /= sNorm;

  const recent7 = windowSeries.slice(-7);
  const prev30 = windowSeries.slice(-37, -7);
  const recent7Avg = recent7.reduce((s, v) => s + v, 0) / recent7.length;
  const baselineAvg =
    prev30.length > 0
      ? prev30.reduce((s, v) => s + v, 0) / prev30.length
      : recent7Avg;

  const sqErr =
    residuals.slice(-30).reduce((s, r) => s + r * r, 0) /
    Math.max(1, Math.min(30, residuals.length));
  const residualStd = Math.max(level * 0.08, Math.sqrt(sqErr));

  return buildForecastFromRate({
    facility,
    medicine,
    currentStock,
    baseLevel: level,
    trendPerDay: trend,
    seasonal,
    residualStd,
    recent7Avg,
    baselineAvg,
    referenceDate,
    simParams,
    lastDate: sorted[n - 1]?.date ?? referenceDate,
  });
}

function buildForecastFromRate(input: {
  facility: Facility;
  medicine: Medicine;
  currentStock: number;
  baseLevel: number;
  trendPerDay: number;
  seasonal: number[];
  residualStd: number;
  recent7Avg: number;
  baselineAvg: number;
  referenceDate: string;
  simParams: SimulationParams;
  lastDate: string;
}): Forecast {
  const {
    facility,
    medicine,
    currentStock,
    baseLevel,
    trendPerDay,
    seasonal,
    residualStd,
    recent7Avg,
    baselineAvg,
    referenceDate,
    simParams,
  } = input;

  // Simulation multipliers
  const globalSurge = 1 + simParams.demandSurgePct / 100;
  const isOutbreakBlock =
    simParams.outbreakBlock !== null &&
    simParams.outbreakBlock === facility.block;
  const outbreakMult = isOutbreakBlock ? 1.45 : 1.0;

  // If another facility is in outage, neighboring facilities absorb +15% spillover
  const isSpilloverNeighbor =
    simParams.outageFacilityId !== null &&
    simParams.outageFacilityId !== facility.id &&
    facility.type !== 'WAREHOUSE';
  const spilloverMult = isSpilloverNeighbor ? 1.15 : 1.0;

  const isOutageSelf = simParams.outageFacilityId === facility.id;
  const effectiveMultiplier = Math.max(
    0.2,
    globalSurge * outbreakMult * spilloverMult
  );

  // Recent momentum blend (70% Holt-Winters level, 30% recent 7d average)
  const blendedLevel = baseLevel * 0.7 + recent7Avg * 0.3;

  const dailyForecast: DailyForecastPoint[] = [];
  let runningStock = currentStock;
  let exactStockoutDay: number | null = currentStock <= 0 ? 0 : null;
  let total30Demand = 0;

  const refDayOfWeek = new Date(`${referenceDate}T00:00:00Z`).getUTCDay();

  for (let h = 1; h <= 30; h++) {
    const sIdx = (refDayOfWeek + h) % 7;
    const rawPoint = Math.max(
      0.1,
      (blendedLevel + trendPerDay * Math.min(h, 14)) *
        seasonal[sIdx] *
        effectiveMultiplier
    );
    const predicted = Math.round(rawPoint * 100) / 100;
    const uncertainty = 1.28 * residualStd * Math.sqrt(1 + 0.04 * h) * effectiveMultiplier;
    const p10 = Math.round(Math.max(0.05, predicted - uncertainty) * 100) / 100;
    const p90 = Math.round((predicted + uncertainty) * 100) / 100;

    const prevStock = runningStock;
    runningStock = Math.max(0, runningStock - predicted);

    if (exactStockoutDay === null && prevStock > 0 && runningStock <= 0) {
      const fraction = prevStock / Math.max(0.01, predicted);
      exactStockoutDay = h - 1 + fraction;
    }

    total30Demand += predicted;
    dailyForecast.push({
      date: addDays(referenceDate, h),
      dayOffset: h,
      predicted,
      p10,
      p90,
      projectedStock: Math.round(runningStock * 10) / 10,
    });
  }

  const avgDailyDemand = Math.round((total30Demand / 30) * 100) / 100;
  let daysOfCover: number;
  if (currentStock <= 0) {
    daysOfCover = 0;
  } else if (exactStockoutDay !== null) {
    daysOfCover = Math.round(exactStockoutDay * 10) / 10;
  } else {
    daysOfCover = Math.min(
      365,
      Math.round((currentStock / Math.max(0.1, avgDailyDemand)) * 10) / 10
    );
  }

  const hoursRemaining = Math.round(daysOfCover * 24);
  const projectedStockoutDate =
    daysOfCover < 90 ? addDays(referenceDate, Math.floor(daysOfCover)) : null;

  const effectiveLeadTime = medicine.leadTimeDays + simParams.supplierDelayDays;
  const safetyStock = Math.ceil(
    avgDailyDemand * medicine.safetyStockDays +
      1.65 * Math.sqrt(effectiveLeadTime) * residualStd * 0.5
  );
  const reorderPoint = Math.ceil(
    avgDailyDemand * effectiveLeadTime + safetyStock
  );

  // Driver percentages for Explainability
  const surgePct =
    baselineAvg > 0
      ? Math.round(((recent7Avg - baselineAvg) / baselineAvg) * 100)
      : 0;
  const trendPct =
    blendedLevel > 0
      ? Math.round(((trendPerDay * 14) / blendedLevel) * 100)
      : 0;

  const refMonth = new Date(`${referenceDate}T00:00:00Z`).getUTCMonth();
  const isMonsoonMonth = refMonth >= 5 && refMonth <= 8;
  const seasonalityPct = medicine.monsoonSensitive
    ? isMonsoonMonth
      ? 24
      : 6
    : medicine.id === 'med-salbutamol' && (refMonth >= 10 || refMonth <= 0)
      ? 18
      : 4;

  const riskLevel: RiskLevel = isOutageSelf ? 'CRITICAL' : classifyRisk(daysOfCover);

  const drivers: FeatureContribution[] = buildFeatureDrivers({
    surgePct,
    seasonalityPct,
    trendPct,
    currentStock,
    reorderPoint,
    safetyStock,
    simParams,
    isOutbreakBlock,
    isOutageSelf,
    medicine,
  });

  const cv = residualStd / Math.max(0.5, blendedLevel);
  const confidence = Math.max(
    62,
    Math.min(96, Math.round((1 - Math.min(0.35, cv)) * 100))
  );

  return {
    facilityId: facility.id,
    medicineId: medicine.id,
    currentStock,
    safetyStock,
    reorderPoint,
    avgDailyDemand,
    recent7DayAvg: Math.round(recent7Avg * 100) / 100,
    baselineAvg: Math.round(baselineAvg * 100) / 100,
    daysOfCover,
    hoursRemaining,
    projectedStockoutDate,
    riskLevel,
    trendPct,
    seasonalityPct,
    surgePct,
    confidence,
    dailyForecast,
    drivers,
  };
}

function buildFeatureDrivers(args: {
  surgePct: number;
  seasonalityPct: number;
  trendPct: number;
  currentStock: number;
  reorderPoint: number;
  safetyStock: number;
  simParams: SimulationParams;
  isOutbreakBlock: boolean;
  isOutageSelf: boolean;
  medicine: Medicine;
}): FeatureContribution[] {
  const {
    surgePct,
    seasonalityPct,
    trendPct,
    currentStock,
    reorderPoint,
    safetyStock,
    simParams,
    isOutbreakBlock,
    isOutageSelf,
    medicine,
  } = args;

  const drivers: FeatureContribution[] = [];

  if (surgePct !== 0) {
    drivers.push({
      factor: surgePct > 0 ? 'Recent demand surge' : 'Demand moderation',
      impactPct: surgePct,
      description:
        surgePct > 0
          ? `Last 7-day dispensing is ${surgePct}% above the 30-day baseline.`
          : `Last 7-day dispensing is ${Math.abs(surgePct)}% below the 30-day baseline.`,
    });
  }

  drivers.push({
    factor: medicine.monsoonSensitive
      ? 'Monsoon & epidemiological seasonality'
      : 'Seasonal clinic cycle',
    impactPct: seasonalityPct,
    description: medicine.monsoonSensitive
      ? 'Bihar seasonal morbidity pattern factored into weekly smoothing.'
      : 'Chronic & seasonal outpatient utilization index.',
  });

  if (Math.abs(trendPct) >= 2) {
    drivers.push({
      factor: 'Holt-Winters trend component',
      impactPct: trendPct,
      description: `14-day directional slope shifts baseline demand by ${trendPct > 0 ? '+' : ''}${trendPct}%.`,
    });
  }

  if (currentStock < safetyStock) {
    const gapPct = Math.round(
      ((safetyStock - currentStock) / Math.max(1, safetyStock)) * 45
    );
    drivers.push({
      factor: 'Safety-stock breach',
      impactPct: Math.max(12, gapPct),
      description: `On-hand stock (${currentStock}) is below the ${medicine.safetyStockDays}-day safety buffer (${safetyStock}).`,
    });
  } else if (currentStock < reorderPoint) {
    drivers.push({
      factor: 'Below reorder point',
      impactPct: 14,
      description: `Stock (${currentStock}) has crossed below reorder threshold (${reorderPoint}).`,
    });
  } else {
    drivers.push({
      factor: 'Buffer stock cushion',
      impactPct: -22,
      description: `Current stock (${currentStock}) sits comfortably above reorder point (${reorderPoint}).`,
    });
  }

  if (simParams.supplierDelayDays > 0) {
    drivers.push({
      factor: 'Simulated supplier delay',
      impactPct: simParams.supplierDelayDays * 5,
      description: `+${simParams.supplierDelayDays} days added to supplier replenishment lead time.`,
    });
  }

  if (simParams.demandSurgePct !== 0) {
    drivers.push({
      factor: 'What-If demand shock',
      impactPct: simParams.demandSurgePct,
      description: `Simulated district-wide demand adjustment of ${simParams.demandSurgePct > 0 ? '+' : ''}${simParams.demandSurgePct}%.`,
    });
  }

  if (isOutbreakBlock) {
    drivers.push({
      factor: 'Localized block outbreak',
      impactPct: 45,
      description: 'Active outbreak simulation adding +45% acute demand in this block.',
    });
  }

  if (isOutageSelf) {
    drivers.push({
      factor: 'Simulated facility outage',
      impactPct: 60,
      description: 'Facility flagged offline — cold-chain & stock require immediate evacuation.',
    });
  }

  return drivers.sort((a, b) => Math.abs(b.impactPct) - Math.abs(a.impactPct));
}
