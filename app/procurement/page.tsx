'use client';

import React, { useMemo } from 'react';
import { Download, Printer, CheckCircle2, ShoppingCart } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { Button, Card } from '@/components/ui/primitives';
import { cn, formatInr } from '@/lib/utils';

export default function ProcurementPage() {
  const { dataset, mesh, generatedPOIds, generatePurchaseRequest } = useMesh();

  const medMap = useMemo(
    () => new Map(dataset.medicines.map((m) => [m.id, m])),
    [dataset.medicines]
  );

  const totalBudgetInr = mesh.procurement.reduce(
    (s, p) => s + p.estimatedCostInr,
    0
  );
  const urgentCount = mesh.procurement.filter(
    (p) => p.priority === 'URGENT' && p.recommendedOrderQty > 0
  ).length;

  const exportCsv = () => {
    const header = [
      'PO_ID',
      'Medicine',
      'Priority',
      'Network_Stock',
      'In_Transit',
      'Covered_By_Transfers',
      'Uncovered_Shortfall',
      'Reorder_Point',
      'EOQ_Suggestion',
      'Recommended_Order_Qty',
      'Order_By_Date',
      'Lead_Time_Days',
      'Estimated_Cost_INR',
    ];
    const rows = mesh.procurement.map((p) => {
      const med = medMap.get(p.medicineId);
      return [
        p.id,
        `"${med?.name ?? p.medicineId}"`,
        p.priority,
        p.totalNetworkStock,
        p.inTransitUnits,
        p.coveredByRedistributionUnits,
        p.uncoveredShortfallUnits,
        p.reorderPointUnits,
        p.eoqQuantity,
        p.recommendedOrderQty,
        p.orderByDate,
        p.supplierLeadTimeDays,
        p.estimatedCostInr,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medimesh-procurement-${dataset.referenceDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Intelligent Procurement Planner
            </h1>
            <p className="text-sm text-muted-foreground">
              Computes Reorder Point (lead-time demand + safety stock + lead-time
              variability), EOQ, and net order quantities after accounting for
              internal transfers.
            </p>
          </div>
          <div className="no-print flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="w-4 h-4" />
              Printable PDF
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">
              Urgent Reorder Items
            </div>
            <div className="font-mono text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
              {urgentCount} medicines
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">
              Estimated Procurement Value
            </div>
            <div className="font-mono text-2xl font-bold mt-1">
              {formatInr(totalBudgetInr)}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">
              Demand Covered by Transfers
            </div>
            <div className="font-mono text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
              {mesh.procurement.reduce(
                (s, p) => s + p.coveredByRedistributionUnits,
                0
              )}{' '}
              units
            </div>
          </Card>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Medicine</th>
                  <th className="text-center px-4 py-3 font-semibold">Priority</th>
                  <th className="text-right px-4 py-3 font-semibold">Network Stock</th>
                  <th className="text-right px-4 py-3 font-semibold">ROP / EOQ</th>
                  <th className="text-right px-4 py-3 font-semibold">Via Transfers</th>
                  <th className="text-right px-4 py-3 font-semibold">Lead Time</th>
                  <th className="text-right px-4 py-3 font-semibold">Rec. Order Qty</th>
                  <th className="text-right px-4 py-3 font-semibold">Order By</th>
                  <th className="text-right px-4 py-3 font-semibold">Est. Cost</th>
                  <th className="no-print text-right px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {mesh.procurement.map((pr) => {
                  const med = medMap.get(pr.medicineId);
                  const isGenerated = Boolean(generatedPOIds[pr.id]);
                  return (
                    <tr key={pr.id} className="hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold">
                          {med?.name ?? pr.medicineId}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          Demand: {pr.avgNetworkDailyDemand}/d · In-transit:{' '}
                          {pr.inTransitUnits}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={cn(
                            'text-[11px] font-semibold px-2 py-0.5 rounded-full border',
                            pr.priority === 'URGENT'
                              ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30'
                              : pr.priority === 'HIGH'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          )}
                        >
                          {pr.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {pr.totalNetworkStock}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                        {pr.reorderPointUnits} / {pr.eoqQuantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-teal-600 dark:text-teal-400">
                        {pr.coveredByRedistributionUnits}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {pr.supplierLeadTimeDays}d
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold">
                        {pr.recommendedOrderQty}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {pr.orderByDate}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">
                        {formatInr(pr.estimatedCostInr)}
                      </td>
                      <td className="no-print px-4 py-3 text-right">
                        {pr.recommendedOrderQty === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            Sufficient
                          </span>
                        ) : isGenerated ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            PR Queued
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => generatePurchaseRequest(pr.id)}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            Generate PR
                          </Button>
                        )}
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
