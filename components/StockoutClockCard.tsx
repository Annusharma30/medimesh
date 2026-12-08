'use client';

import React, { useEffect, useState } from 'react';
import { Clock, HelpCircle, Snowflake, ArrowRightLeft } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Facility, Forecast, Medicine, TransferProposal } from '@/types';
import { Card, RiskBadge } from './ui/primitives';
import { cn } from '@/lib/utils';

export function StockoutClockCard({
  forecast,
  facility,
  medicine,
  matchingProposal,
  onInspectWhy,
  onSelectProposal,
}: {
  forecast: Forecast;
  facility: Facility;
  medicine: Medicine;
  matchingProposal?: TransferProposal;
  onInspectWhy: () => void;
  onSelectProposal?: (proposalId: string) => void;
}) {
  // Live second-by-second ticking offset for the hero Stockout Clock feel
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((s) => (s + 1) % 3600);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const totalRemainingSecs = Math.max(
    0,
    Math.round(forecast.daysOfCover * 86400) - elapsedSeconds
  );
  const d = Math.floor(totalRemainingSecs / 86400);
  const h = Math.floor((totalRemainingSecs % 86400) / 3600);
  const m = Math.floor((totalRemainingSecs % 3600) / 60);
  const s = totalRemainingSecs % 60;

  const sparkData = forecast.dailyForecast.slice(0, 14).map((pt) => ({
    day: pt.dayOffset,
    stock: pt.projectedStock,
  }));

  const borderGlow =
    forecast.riskLevel === 'CRITICAL'
      ? 'border-red-500/40 shadow-red-500/5'
      : forecast.riskLevel === 'HIGH'
        ? 'border-amber-500/35'
        : forecast.riskLevel === 'WATCH'
          ? 'border-yellow-500/30'
          : 'border-border';

  const strokeColor =
    forecast.riskLevel === 'CRITICAL'
      ? '#EF4444'
      : forecast.riskLevel === 'HIGH'
        ? '#F59E0B'
        : forecast.riskLevel === 'WATCH'
          ? '#EAB308'
          : '#14B8A6';

  return (
    <Card
      className={cn(
        'p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-md',
        borderGlow
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-teal-700 dark:text-teal-300 truncate">
              {facility.shortName}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
              {facility.type}
            </span>
          </div>
          <h3 className="font-display font-semibold text-sm mt-0.5 truncate flex items-center gap-1.5">
            {medicine.name}
            {medicine.coldChainRequired && (
              <span title="Cold-chain required (2–8°C)">
                <Snowflake className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              </span>
            )}
          </h3>
        </div>
        <RiskBadge risk={forecast.riskLevel} />
      </div>

      {/* Hero Stockout Clock Countdown */}
      <div className="rounded-lg bg-muted/55 px-3 py-2.5 flex items-center justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Stockout Clock
          </div>
          <div
            className={cn(
              'font-mono text-lg font-bold tracking-tight mt-0.5',
              forecast.riskLevel === 'CRITICAL'
                ? 'text-red-600 dark:text-red-400'
                : forecast.riskLevel === 'HIGH'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-foreground'
            )}
          >
            {forecast.daysOfCover >= 90 ? (
              '90+ days'
            ) : forecast.daysOfCover <= 0 ? (
              'STOCKOUT (0d)'
            ) : (
              <>
                {d}d {String(h).padStart(2, '0')}h{' '}
                <span className="text-xs font-normal opacity-75">
                  {String(m).padStart(2, '0')}m {String(s).padStart(2, '0')}s
                </span>
              </>
            )}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {forecast.currentStock} {medicine.unit} · {forecast.avgDailyDemand}/day
          </div>
        </div>

        <div className="w-20 h-12 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData}>
              <Area
                type="monotone"
                dataKey="stock"
                stroke={strokeColor}
                strokeWidth={2}
                fill={strokeColor}
                fillOpacity={0.18}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={onInspectWhy}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5 text-teal-500" />
          Why?
        </button>

        {matchingProposal ? (
          <button
            type="button"
            onClick={() => onSelectProposal?.(matchingProposal.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Fix: {matchingProposal.quantity}u ({matchingProposal.id})
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            ROP: {forecast.reorderPoint}
          </span>
        )}
      </div>
    </Card>
  );
}
