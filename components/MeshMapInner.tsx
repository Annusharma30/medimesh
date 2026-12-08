'use client';

import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Tooltip,
  useMap,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Facility, Forecast, RiskLevel, TransferProposal } from '@/types';
import { cn, formatCountdown } from '@/lib/utils';

const RISK_PRIORITY: Record<RiskLevel, number> = {
  CRITICAL: 3,
  HIGH: 2,
  WATCH: 1,
  SAFE: 0,
};

const RISK_COLOR: Record<RiskLevel, string> = {
  CRITICAL: '#EF4444',
  HIGH: '#F59E0B',
  WATCH: '#EAB308',
  SAFE: '#14B8A6',
};

function FitBounds({ facilities }: { facilities: Facility[] }) {
  const map = useMap();
  useEffect(() => {
    if (facilities.length === 0) return;
    const lats = facilities.map((f) => f.lat);
    const lngs = facilities.map((f) => f.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    map.fitBounds(
      [
        [minLat - 0.04, minLng - 0.06],
        [maxLat + 0.04, maxLng + 0.06],
      ],
      { animate: false }
    );
  }, [facilities, map]);
  return null;
}

export default function MeshMapInner({
  facilities,
  forecasts,
  proposals,
  selectedFacilityId,
  selectedProposalId,
  outageFacilityId,
  darkMode,
  onSelectFacility,
  onSelectProposal,
}: {
  facilities: Facility[];
  forecasts: Forecast[];
  proposals: TransferProposal[];
  selectedFacilityId?: string;
  selectedProposalId?: string | null;
  outageFacilityId?: string | null;
  darkMode: boolean;
  onSelectFacility?: (id: string) => void;
  onSelectProposal?: (id: string) => void;
}) {
  const facMap = new Map(facilities.map((f) => [f.id, f]));

  const facilityStats = new Map<
    string,
    { totalStock: number; worstRisk: RiskLevel; minDays: number }
  >();

  for (const f of facilities) {
    const facForecasts = forecasts.filter((fc) => fc.facilityId === f.id);
    const totalStock = facForecasts.reduce((s, fc) => s + fc.currentStock, 0);
    let worstRisk: RiskLevel = 'SAFE';
    let minDays = 999;
    for (const fc of facForecasts) {
      if (RISK_PRIORITY[fc.riskLevel] > RISK_PRIORITY[worstRisk]) {
        worstRisk = fc.riskLevel;
      }
      if (fc.daysOfCover < minDays) {
        minDays = fc.daysOfCover;
      }
    }
    if (outageFacilityId === f.id) worstRisk = 'CRITICAL';
    facilityStats.set(f.id, { totalStock, worstRisk, minDays });
  }

  const maxStock = Math.max(
    100,
    ...Array.from(facilityStats.values()).map((s) => s.totalStock)
  );

  return (
    <div
      className={cn(
        'relative w-full h-full rounded-xl overflow-hidden border border-border',
        darkMode ? 'bg-slate-950' : 'bg-slate-100'
      )}
    >
      <MapContainer
        center={[25.55, 85.15]}
        zoom={10}
        scrollWheelZoom={true}
        className="w-full h-full min-h-[360px]"
        style={{
          background: darkMode ? '#071120' : '#EBF3F9',
        }}
      >
        <FitBounds facilities={facilities} />
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className={
            darkMode
              ? 'brightness-[0.65] contrast-[1.15] invert hue-rotate-180 saturate-[0.55]'
              : 'saturate-[0.75] brightness-[1.02]'
          }
        />

        {/* Animated Transfer Arcs */}
        {proposals.map((p) => {
          const donor = facMap.get(p.donorFacilityId);
          const rec = facMap.get(p.receiverFacilityId);
          if (!donor || !rec) return null;

          const isSelected = p.id === selectedProposalId;
          const color =
            p.status === 'REJECTED'
              ? '#64748B'
              : p.status === 'RECEIVED'
                ? '#10B981'
                : p.status === 'APPROVED' || p.status === 'DISPATCHED'
                  ? '#3B82F6'
                  : p.coldChainRequired
                    ? '#38BDF8'
                    : '#14B8A6';

          // Slight curve midpoint so bidirectional routes don't overlap identically
          const midLat = (donor.lat + rec.lat) / 2 + (donor.lng - rec.lng) * 0.08;
          const midLng = (donor.lng + rec.lng) / 2 + (rec.lat - donor.lat) * 0.08;

          return (
            <Polyline
              key={p.id}
              positions={[
                [donor.lat, donor.lng],
                [midLat, midLng],
                [rec.lat, rec.lng],
              ]}
              pathOptions={{
                color,
                weight: isSelected ? 5 : 3,
                opacity: p.status === 'REJECTED' ? 0.35 : isSelected ? 0.98 : 0.8,
                dashArray: p.status === 'RECEIVED' ? undefined : '8 8',
                className:
                  p.status === 'RECEIVED' || p.status === 'REJECTED'
                    ? undefined
                    : 'mesh-flow-line',
              }}
              eventHandlers={{
                click: () => onSelectProposal?.(p.id),
              }}
            >
              <Tooltip sticky>
                <div className="text-xs font-sans">
                  <div className="font-bold">
                    {p.id}: {donor.shortName} → {rec.shortName}
                  </div>
                  <div>
                    {p.quantity} units · {p.distanceKm} km · ETA {p.etaHours}h
                  </div>
                  <div className="text-teal-700 font-semibold">
                    Click to inspect / approve
                  </div>
                </div>
              </Tooltip>
            </Polyline>
          );
        })}

        {/* Facility Nodes */}
        {facilities.map((fac) => {
          const st = facilityStats.get(fac.id) ?? {
            totalStock: 0,
            worstRisk: 'SAFE' as RiskLevel,
            minDays: 30,
          };
          const radius =
            fac.type === 'WAREHOUSE'
              ? 16
              : Math.round(9 + (st.totalStock / maxStock) * 11);
          const color = RISK_COLOR[st.worstRisk];
          const isSelected = fac.id === selectedFacilityId;

          return (
            <CircleMarker
              key={fac.id}
              center={[fac.lat, fac.lng]}
              radius={isSelected ? radius + 3 : radius}
              pathOptions={{
                color: isSelected ? '#FFFFFF' : color,
                weight: isSelected ? 3 : 2,
                fillColor: color,
                fillOpacity: 0.8,
              }}
              eventHandlers={{
                click: () => onSelectFacility?.(fac.id),
              }}
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <div className="text-xs font-sans space-y-0.5">
                  <div className="font-bold">
                    {fac.shortName} ({fac.type})
                  </div>
                  <div>Total Stock: {st.totalStock} units</div>
                  <div>
                    Lowest Cover:{' '}
                    {st.minDays >= 90 ? '90+ days' : formatCountdown(st.minDays)}
                  </div>
                  {outageFacilityId === fac.id && (
                    <div className="text-red-600 font-bold">
                      SIMULATED OUTAGE
                    </div>
                  )}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-[400] glass-card rounded-lg px-3 py-2 text-[11px] flex flex-wrap items-center gap-3 shadow-md">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Critical (&lt;5d)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> High (&lt;10d)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> Watch
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-500" /> Safe / Surplus
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-sky-400" /> Transfer Route
        </span>
      </div>
    </div>
  );
}
