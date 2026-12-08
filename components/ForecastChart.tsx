'use client';

import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { ConsumptionRecord, Forecast, Medicine } from '@/types';
import { Card } from './ui/primitives';

export function ForecastChart({
  forecast,
  history,
  medicine,
  facilityName,
}: {
  forecast: Forecast;
  history: ConsumptionRecord[];
  medicine: Medicine;
  facilityName: string;
}) {
  const last21 = [...history]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-21);

  const demandSeries = [
    ...last21.map((r) => ({
      date: r.date.slice(5),
      actual: r.quantity,
      predicted: null as number | null,
      band: null as [number, number] | null,
    })),
    ...forecast.dailyForecast.map((pt) => ({
      date: pt.date.slice(5),
      actual: null as number | null,
      predicted: pt.predicted,
      band: [pt.p10, pt.p90] as [number, number],
    })),
  ];

  const depletionSeries = forecast.dailyForecast.map((pt) => ({
    date: pt.date.slice(5),
    withoutAction: pt.projectedStock,
    withTransfers: pt.projectedStockWithActions ?? pt.projectedStock,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-display font-semibold text-sm">
              Daily Demand History & Holt-Winters Forecast (P10–P90)
            </h3>
            <p className="text-xs text-muted-foreground">
              {facilityName} · {medicine.name} ({medicine.unit}/day)
            </p>
          </div>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted">
            Avg: {forecast.avgDailyDemand}/d
          </span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={demandSeries}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={16} />
              <YAxis tick={{ fontSize: 11 }} width={36} />
              <Tooltip
                contentStyle={{
                  fontSize: '12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(15, 23, 42, 0.92)',
                  color: '#F8FAFC',
                  border: 'none',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="band"
                name="P10–P90 Band"
                stroke="none"
                fill="#14B8A6"
                fillOpacity={0.22}
              />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Consumption"
                stroke="#64748B"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Forecast Demand"
                stroke="#14B8A6"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-display font-semibold text-sm">
              Projected Stock Depletion & Reorder Point
            </h3>
            <p className="text-xs text-muted-foreground">
              Baseline depletion vs. with Redistribution Proposals
            </p>
          </div>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted">
            ROP: {forecast.reorderPoint} · Safety: {forecast.safetyStock}
          </span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={depletionSeries}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} minTickGap={16} />
              <YAxis tick={{ fontSize: 11 }} width={40} />
              <Tooltip
                contentStyle={{
                  fontSize: '12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(15, 23, 42, 0.92)',
                  color: '#F8FAFC',
                  border: 'none',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine
                y={forecast.reorderPoint}
                stroke="#F59E0B"
                strokeDasharray="4 4"
                label={{
                  value: 'Reorder Point',
                  position: 'insideTopRight',
                  fill: '#F59E0B',
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={forecast.safetyStock}
                stroke="#EF4444"
                strokeDasharray="3 3"
                label={{
                  value: 'Safety Stock',
                  position: 'insideBottomRight',
                  fill: '#EF4444',
                  fontSize: 10,
                }}
              />
              <Area
                type="monotone"
                dataKey="withoutAction"
                name="Without Action"
                stroke="#EF4444"
                fill="#EF4444"
                fillOpacity={0.14}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="withTransfers"
                name="With Mesh Transfers"
                stroke="#14B8A6"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
