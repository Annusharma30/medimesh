'use client';

import React from 'react';
import { Sparkles, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Facility, Forecast, Medicine, TransferProposal } from '@/types';
import { buildForecastExplanation } from '@/lib/explain';
import { Card, RiskBadge } from './ui/primitives';
import { cn, formatCountdown } from '@/lib/utils';

export function ExplainPanel({
  forecast,
  facility,
  medicine,
  matchingProposal,
}: {
  forecast: Forecast;
  facility: Facility;
  medicine: Medicine;
  matchingProposal?: TransferProposal;
}) {
  const narrative = buildForecastExplanation({
    forecast,
    facility,
    medicine,
    matchingProposal,
  });

  const maxAbs = Math.max(
    25,
    ...forecast.drivers.map((d) => Math.abs(d.impactPct))
  );

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
            <Sparkles className="w-3.5 h-3.5" />
            AI Decision Intelligence · Why?
          </div>
          <h3 className="font-display font-semibold text-base mt-1">
            {facility.shortName} · {medicine.name}
          </h3>
        </div>
        <RiskBadge risk={forecast.riskLevel} />
      </div>

      <p className="text-sm leading-relaxed text-foreground/90 bg-muted/50 rounded-lg p-3 border border-border/70">
        {narrative}
      </p>

      {/* Feature Contribution Bars */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            Feature Contribution Drivers
          </span>
          <span className="font-mono">
            Model Confidence: {forecast.confidence}%
          </span>
        </div>

        <div className="space-y-2">
          {forecast.drivers.map((driver) => {
            const widthPct = Math.min(
              100,
              Math.max(8, Math.round((Math.abs(driver.impactPct) / maxAbs) * 100))
            );
            const isRiskDriver = driver.impactPct > 0;
            return (
              <div key={driver.factor} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{driver.factor}</span>
                  <span
                    className={cn(
                      'font-mono font-semibold',
                      isRiskDriver
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    )}
                  >
                    {driver.impactPct > 0 ? `+${driver.impactPct}%` : `${driver.impactPct}%`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      isRiskDriver
                        ? driver.impactPct >= 30
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                        : 'bg-teal-500'
                    )}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {driver.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          {forecast.daysOfCover < 10 ? (
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          )}
          Depletion: {formatCountdown(forecast.daysOfCover)} · Safety Buffer:{' '}
          {forecast.safetyStock} {medicine.unit}
        </span>
        <span className="text-[11px]">
          Decision support only · Human approval required
        </span>
      </div>
    </Card>
  );
}
