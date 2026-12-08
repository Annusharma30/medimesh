'use client';

import React, { useMemo, useState } from 'react';
import { Search, Snowflake } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { ForecastChart } from '@/components/ForecastChart';
import { ExplainPanel } from '@/components/ExplainPanel';
import { Card, RiskBadge } from '@/components/ui/primitives';
import { cn, formatCountdown } from '@/lib/utils';

export default function InventoryPage() {
  const {
    dataset,
    mesh,
    selectedFacilityId,
    setSelectedFacilityId,
    selectedMedicineId,
    setSelectedMedicineId,
  } = useMesh();

  const [query, setQuery] = useState('');

  const facMap = useMemo(
    () => new Map(dataset.facilities.map((f) => [f.id, f])),
    [dataset.facilities]
  );
  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  // Ensure selected IDs exist in current dataset (handles Judge Demo switch)
  const activeFac =
    facMap.get(selectedFacilityId) ?? dataset.facilities[0];
  const activeMed =
    medMap.get(selectedMedicineId) ?? dataset.medicines[0];

  const activeForecast =
    mesh.forecasts.find(
      (f) =>
        f.facilityId === activeFac?.id && f.medicineId === activeMed?.id
    ) ?? mesh.forecasts[0];

  const activeHistory = useMemo(
    () =>
      dataset.consumptionHistory.filter(
        (r) =>
          r.facilityId === activeFac?.id && r.medicineId === activeMed?.id
      ),
    [activeFac?.id, activeMed?.id, dataset.consumptionHistory]
  );

  const matchingProposal = mesh.proposals.find(
    (p) =>
      p.receiverFacilityId === activeFac?.id &&
      p.medicineId === activeMed?.id &&
      p.status !== 'REJECTED'
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...mesh.forecasts]
      .filter((fc) => {
        if (!q) return true;
        const fac = facMap.get(fc.facilityId);
        const med = medMap.get(fc.medicineId);
        return (
          fac?.name.toLowerCase().includes(q) ||
          fac?.shortName.toLowerCase().includes(q) ||
          med?.name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.daysOfCover - b.daysOfCover);
  }, [facMap, medMap, mesh.forecasts, query]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Inventory & Predictive Demand Forecast
            </h1>
            <p className="text-sm text-muted-foreground">
              Select any facility-medicine row to inspect Holt-Winters P10–P90
              forecasts, depletion curves, and AI feature drivers.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter facility or medicine..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-input bg-card text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* Drill-down Charts + Explain Panel */}
        {activeForecast && activeFac && activeMed && (
          <div className="space-y-4">
            <ForecastChart
              forecast={activeForecast}
              history={activeHistory}
              medicine={activeMed}
              facilityName={activeFac.shortName}
            />
            <ExplainPanel
              forecast={activeForecast}
              facility={activeFac}
              medicine={activeMed}
              matchingProposal={matchingProposal}
            />
          </div>
        )}

        {/* Inventory Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Facility</th>
                  <th className="text-left px-4 py-3 font-semibold">Medicine</th>
                  <th className="text-right px-4 py-3 font-semibold">On Hand</th>
                  <th className="text-right px-4 py-3 font-semibold">Daily Demand</th>
                  <th className="text-right px-4 py-3 font-semibold">Safety / ROP</th>
                  <th className="text-right px-4 py-3 font-semibold">Stockout Clock</th>
                  <th className="text-center px-4 py-3 font-semibold">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredRows.map((fc) => {
                  const fac = facMap.get(fc.facilityId);
                  const med = medMap.get(fc.medicineId);
                  if (!fac || !med) return null;
                  const isSelected =
                    fc.facilityId === activeFac?.id &&
                    fc.medicineId === activeMed?.id;
                  return (
                    <tr
                      key={`${fc.facilityId}-${fc.medicineId}`}
                      onClick={() => {
                        setSelectedFacilityId(fc.facilityId);
                        setSelectedMedicineId(fc.medicineId);
                      }}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-muted/50',
                        isSelected && 'bg-teal-500/10'
                      )}
                    >
                      <td className="px-4 py-2.5 font-medium">
                        {fac.shortName}{' '}
                        <span className="text-[11px] text-muted-foreground">
                          ({fac.type})
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center gap-1.5">
                          {med.name}
                          {med.coldChainRequired && (
                            <Snowflake className="w-3.5 h-3.5 text-sky-500" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {fc.currentStock}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                        {fc.avgDailyDemand}/d
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-muted-foreground">
                        {fc.safetyStock} / {fc.reorderPoint}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {formatCountdown(fc.daysOfCover)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <RiskBadge risk={fc.riskLevel} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
