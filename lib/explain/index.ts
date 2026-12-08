import {
  ExpiryRiskItem,
  Facility,
  Forecast,
  Medicine,
  MeshHealthMetrics,
  PurchaseRequest,
  TransferProposal,
} from '@/types';
import { formatCountdown, formatInr } from '@/lib/utils';

export interface GroundedSourceRow {
  label: string;
  metric: string;
}

export interface ExplainResponse {
  answer: string;
  usedGemini: boolean;
  sources: GroundedSourceRow[];
}

export function buildForecastExplanation(input: {
  forecast: Forecast;
  facility: Facility;
  medicine: Medicine;
  matchingProposal?: TransferProposal;
}): string {
  const { forecast, facility, medicine, matchingProposal } = input;

  const demandDelta =
    forecast.surgePct > 0
      ? `recent 7-day demand is running ${forecast.surgePct}% above the 30-day baseline`
      : forecast.surgePct < 0
        ? `recent demand has cooled ${Math.abs(forecast.surgePct)}% vs baseline`
        : `demand is tracking close to its seasonal baseline`;

  const stockSituation =
    forecast.daysOfCover < 5
      ? `CRITICAL: ${facility.shortName} has only ${forecast.currentStock} ${medicine.unit} of ${medicine.name} (~${formatCountdown(forecast.daysOfCover)} remaining at ${forecast.avgDailyDemand}/day).`
      : forecast.daysOfCover < 10
        ? `HIGH RISK: ${facility.shortName} holds ${forecast.currentStock} ${medicine.unit} (~${formatCountdown(forecast.daysOfCover)} of cover).`
        : forecast.daysOfCover < 20
          ? `WATCH: ${facility.shortName} holds ${forecast.currentStock} ${medicine.unit} (~${formatCountdown(forecast.daysOfCover)} of cover).`
          : `SAFE: ${facility.shortName} holds ${forecast.currentStock} ${medicine.unit} (${Math.round(forecast.daysOfCover)} days of cover), well above the ${forecast.safetyStock}-unit safety buffer.`;

  const actionLine = matchingProposal
    ? `Recommended action: Approve Transfer ${matchingProposal.id} (${matchingProposal.quantity} ${medicine.unit} from ${matchingProposal.donorFacilityId} batch ${matchingProposal.batchNo}), extending cover to ${matchingProposal.receiverDaysOfCoverAfter} days and avoiding ${formatInr(matchingProposal.wastagePreventedInr)} expiry wastage.`
    : forecast.currentStock <= forecast.reorderPoint
      ? `Recommended action: Include in next Central Medical Store purchase order (reorder point: ${forecast.reorderPoint} ${medicine.unit}).`
      : `Recommended action: Maintain FEFO dispensing and monitor weekly seasonality.`;

  return `${stockSituation} Why: ${demandDelta}, with ${forecast.seasonalityPct > 0 ? `+${forecast.seasonalityPct}%` : `${forecast.seasonalityPct}%`} seasonal weighting. ${actionLine}`;
}

/**
 * Deterministic grounded Q&A engine answering questions strictly from live computed mesh metrics.
 */
export function answerMeshQuestion(input: {
  question: string;
  facilities: Facility[];
  medicines: Medicine[];
  forecasts: Forecast[];
  expiryItems: ExpiryRiskItem[];
  proposals: TransferProposal[];
  procurement: PurchaseRequest[];
  health: MeshHealthMetrics;
}): ExplainResponse {
  const {
    question,
    facilities,
    medicines,
    forecasts,
    expiryItems,
    proposals,
    procurement,
    health,
  } = input;

  const q = question.toLowerCase();
  const facMap = new Map(facilities.map((f) => [f.id, f]));
  const medMap = new Map(medicines.map((m) => [m.id, m]));
  const sources: GroundedSourceRow[] = [];

  // 1. Transfer between specific facilities (e.g. "move from B to A")
  if (
    q.includes('move') ||
    q.includes('transfer') ||
    q.includes('redistribut') ||
    q.includes('b to a') ||
    q.includes('from ')
  ) {
    const relevant = proposals.filter((p) => {
      const donor = facMap.get(p.donorFacilityId)?.shortName.toLowerCase() ?? '';
      const rec = facMap.get(p.receiverFacilityId)?.shortName.toLowerCase() ?? '';
      if (q.includes('b to a')) {
        return donor.includes('b') && rec.includes('a');
      }
      return true;
    });

    const top = (relevant.length > 0 ? relevant : proposals).slice(0, 4);
    if (top.length === 0) {
      return {
        answer:
          'There are currently no active redistribution proposals matching your query; all critical deficits require direct procurement.',
        usedGemini: false,
        sources: [
          {
            label: 'Mesh Proposals',
            metric: `${proposals.length} active proposals`,
          },
        ],
      };
    }

    const lines = top.map((p) => {
      const donor = facMap.get(p.donorFacilityId)?.shortName ?? p.donorFacilityId;
      const rec = facMap.get(p.receiverFacilityId)?.shortName ?? p.receiverFacilityId;
      const med = medMap.get(p.medicineId)?.name ?? p.medicineId;
      sources.push({
        label: `${p.id}: ${donor} → ${rec} (${med})`,
        metric: `${p.quantity} units | +${p.stockoutAvoidedDays}d cover | ${p.status}`,
      });
      return `• **${p.id}** (${p.status}): Move **${p.quantity} units** of **${med}** from **${donor}** (batch ${p.batchNo}) to **${rec}** (${p.distanceKm} km, ETA ${p.etaHours}h). Extends ${rec}'s cover from ${p.receiverDaysOfCoverBefore}d to ${p.receiverDaysOfCoverAfter}d${p.wastagePreventedInr > 0 ? ` and saves ${formatInr(p.wastagePreventedInr)} from expiry` : ''}.`;
    });

    return {
      answer: `Recommended transfers grounded in current mesh constraints:\n${lines.join('\n')}`,
      usedGemini: false,
      sources,
    };
  }

  // 2. Expiry / wastage questions
  if (q.includes('expir') || q.includes('wast') || q.includes('fefo')) {
    const atRisk = [...expiryItems]
      .filter((e) => e.expectedToExpireUnused > 0)
      .sort((a, b) => b.wastageValueInr - a.wastageValueInr)
      .slice(0, 5);

    if (atRisk.length === 0) {
      return {
        answer: 'No batches are currently projected to expire unused under forecasted demand.',
        usedGemini: false,
        sources: [{ label: 'Wastage at Risk', metric: '₹0' }],
      };
    }

    const lines = atRisk.map((e) => {
      const fac = facMap.get(e.facilityId)?.shortName ?? e.facilityId;
      const med = medMap.get(e.medicineId)?.name ?? e.medicineId;
      sources.push({
        label: `${e.batchNo} (${fac})`,
        metric: `${e.expectedToExpireUnused} units / ${formatInr(e.wastageValueInr)} in ${e.daysToExpiry}d`,
      });
      return `• **${med}** at **${fac}** (batch ${e.batchNo}, expires in ${e.daysToExpiry}d): **${e.expectedToExpireUnused} units** (${formatInr(e.wastageValueInr)}) at risk → Action: **${e.recommendedAction.replace(/_/g, ' ')}**.`;
    });

    return {
      answer: `Total wastage at risk across the network is **${formatInr(health.wastageAtRiskInr)}**. Top FEFO priorities:\n${lines.join('\n')}`,
      usedGemini: false,
      sources,
    };
  }

  // 3. Procurement / purchase order questions
  if (q.includes('procure') || q.includes('order') || q.includes('buy') || q.includes('po')) {
    const urgent = procurement.filter((p) => p.recommendedOrderQty > 0).slice(0, 5);
    const lines = urgent.map((p) => {
      const med = medMap.get(p.medicineId)?.name ?? p.medicineId;
      sources.push({
        label: `${p.id} ${med}`,
        metric: `Order ${p.recommendedOrderQty} by ${p.orderByDate} (${formatInr(p.estimatedCostInr)})`,
      });
      return `• **${med}** (${p.priority}): Order **${p.recommendedOrderQty} units** by **${p.orderByDate}** (${formatInr(p.estimatedCostInr)}, lead time ${p.supplierLeadTimeDays}d; ${p.coveredByRedistributionUnits} units already covered by transfers).`;
    });

    return {
      answer:
        lines.length > 0
          ? `Recommended Central Medical Store orders after accounting for redistribution:\n${lines.join('\n')}`
          : 'All current needs are covered by on-hand stock and redistribution.',
      usedGemini: false,
      sources,
    };
  }

  // 4. Cold-chain questions
  if (q.includes('cold') || q.includes('insulin') || q.includes('oxytocin') || q.includes('vaccine')) {
    const coldForecasts = forecasts
      .filter((f) => medMap.get(f.medicineId)?.coldChainRequired && f.daysOfCover < 12)
      .sort((a, b) => a.daysOfCover - b.daysOfCover)
      .slice(0, 5);

    const lines = coldForecasts.map((f) => {
      const fac = facMap.get(f.facilityId)?.shortName ?? f.facilityId;
      const med = medMap.get(f.medicineId)?.name ?? f.medicineId;
      sources.push({
        label: `${fac} · ${med}`,
        metric: `${f.currentStock} units (${formatCountdown(f.daysOfCover)})`,
      });
      return `• **${med}** at **${fac}**: ${f.currentStock} units left (${formatCountdown(f.daysOfCover)}), risk **${f.riskLevel}**.`;
    });

    return {
      answer:
        lines.length > 0
          ? `Cold-chain items requiring insulated vehicle dispatch (2–8°C):\n${lines.join('\n')}`
          : 'All cold-chain items currently have >= 12 days of cover.',
      usedGemini: false,
      sources,
    };
  }

  // 5. Default: stockouts this week / critical summary
  const urgentForecasts = forecasts
    .filter((f) => f.daysOfCover < 8)
    .sort((a, b) => a.daysOfCover - b.daysOfCover)
    .slice(0, 6);

  if (urgentForecasts.length === 0) {
    return {
      answer: `Mesh Health Score is **${health.score}/100**. No facility is projected to run out within the next 8 days.`,
      usedGemini: false,
      sources: [
        { label: 'Mesh Health', metric: `${health.score}/100` },
        { label: 'Critical Alerts', metric: `${health.criticalCount}` },
      ],
    };
  }

  const lines = urgentForecasts.map((f) => {
    const fac = facMap.get(f.facilityId)?.shortName ?? f.facilityId;
    const med = medMap.get(f.medicineId)?.name ?? f.medicineId;
    sources.push({
      label: `${fac} · ${med}`,
      metric: `${f.currentStock} units | ${formatCountdown(f.daysOfCover)} | ${f.riskLevel}`,
    });
    return `• **${med}** at **${fac}** (${f.riskLevel}): **${formatCountdown(f.daysOfCover)}** left (${f.currentStock} units @ ${f.avgDailyDemand}/day).`;
  });

  return {
    answer: `**${health.criticalCount} Critical** and **${health.highCount} High-risk** stockout clocks active (Mesh Health **${health.score}/100**). Most urgent this week:\n${lines.join('\n')}`,
    usedGemini: false,
    sources,
  };
}
