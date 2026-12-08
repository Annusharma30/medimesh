'use client';

import React from 'react';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Pill,
  Search,
  LayoutDashboard,
  FlaskConical,
  ArrowRightLeft,
} from 'lucide-react';
import { useMesh } from './MeshContext';

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    dataset,
    setSelectedFacilityId,
    setSelectedMedicineId,
  } = useMesh();

  if (!commandOpen) return null;

  const navigate = (path: string) => {
    setCommandOpen(false);
    router.push(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Palette">
          <div className="flex items-center gap-2 px-3.5 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Command.Input
              autoFocus
              placeholder="Jump to any facility, medicine, or module..."
              className="w-full h-11 bg-transparent text-sm focus:outline-none"
            />
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              ESC
            </kbd>
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1">
            <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
              No matching facility, medicine, or page found.
            </Command.Empty>

            <Command.Group
              heading="Quick Views"
              className="text-[11px] font-semibold text-muted-foreground px-2 py-1"
            >
              <Command.Item
                onSelect={() => navigate('/dashboard')}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-accent"
              >
                <LayoutDashboard className="w-4 h-4 text-teal-500" />
                Command Center (Stockout Clocks & Map)
              </Command.Item>
              <Command.Item
                onSelect={() => navigate('/redistribution')}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-accent"
              >
                <ArrowRightLeft className="w-4 h-4 text-teal-500" />
                Redistribution Hub & Approvals
              </Command.Item>
              <Command.Item
                onSelect={() => navigate('/simulator')}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-accent"
              >
                <FlaskConical className="w-4 h-4 text-teal-500" />
                What-If Lab & Time Machine
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Healthcare Facilities"
              className="text-[11px] font-semibold text-muted-foreground px-2 py-1"
            >
              {dataset.facilities.map((fac) => (
                <Command.Item
                  key={fac.id}
                  value={`${fac.name} ${fac.shortName} ${fac.block} ${fac.type}`}
                  onSelect={() => {
                    setSelectedFacilityId(fac.id);
                    navigate('/inventory');
                  }}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-accent"
                >
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-sky-500" />
                    {fac.name}
                  </span>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {fac.type} · {fac.block}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Essential Medicines"
              className="text-[11px] font-semibold text-muted-foreground px-2 py-1"
            >
              {dataset.medicines.map((med) => (
                <Command.Item
                  key={med.id}
                  value={`${med.name} ${med.genericName} ${med.category}`}
                  onSelect={() => {
                    setSelectedMedicineId(med.id);
                    navigate('/inventory');
                  }}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm cursor-pointer aria-selected:bg-accent"
                >
                  <span className="flex items-center gap-2">
                    <Pill className="w-4 h-4 text-emerald-500" />
                    {med.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {med.category}
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
