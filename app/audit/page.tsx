'use client';

import React from 'react';
import { Download, Printer, ClipboardList } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useMesh } from '@/components/MeshContext';
import { Button, Card } from '@/components/ui/primitives';

export default function AuditPage() {
  const { auditLog, dataset } = useMesh();

  const exportAuditCsv = () => {
    const header = [
      'Event_ID',
      'Timestamp',
      'Actor_Role',
      'Actor_Name',
      'Action',
      'Entity_Type',
      'Entity_ID',
      'Details',
      'Reason',
    ];
    const rows = auditLog.map((e) =>
      [
        e.id,
        e.timestamp,
        e.actorRole,
        `"${e.actorName}"`,
        e.action,
        e.entityType,
        e.entityId,
        `"${e.details.replace(/"/g, '""')}"`,
        `"${(e.reason ?? '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medimesh-audit-log-${dataset.referenceDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-teal-500" />
              Audit Trail & Compliance Reports
            </h1>
            <p className="text-sm text-muted-foreground">
              Every transfer approval, rejection, quantity override, dispatch,
              and purchase request is logged with officer identity and rationale.
            </p>
          </div>
          <div className="no-print flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={exportAuditCsv}>
              <Download className="w-4 h-4" />
              Export Audit CSV
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="w-4 h-4" />
              Print Report
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Event ID</th>
                  <th className="text-left px-4 py-3 font-semibold">Timestamp</th>
                  <th className="text-left px-4 py-3 font-semibold">Officer / Role</th>
                  <th className="text-left px-4 py-3 font-semibold">Action</th>
                  <th className="text-left px-4 py-3 font-semibold">Entity</th>
                  <th className="text-left px-4 py-3 font-semibold">Details & Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {auditLog.map((evt) => (
                  <tr key={evt.id} className="hover:bg-muted/40">
                    <td className="px-4 py-3 font-mono text-xs font-bold">
                      {evt.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {evt.timestamp.replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-xs">{evt.actorName}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {evt.actorRole}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-teal-600 dark:text-teal-400">
                      {evt.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {evt.entityId}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{evt.details}</div>
                      {evt.reason && (
                        <div className="text-muted-foreground mt-0.5 italic">
                          Reason: &ldquo;{evt.reason}&rdquo;
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
