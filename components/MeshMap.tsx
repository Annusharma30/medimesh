'use client';

import dynamic from 'next/dynamic';
import React from 'react';
import { Facility, Forecast, TransferProposal } from '@/types';

const MeshMapInner = dynamic(() => import('./MeshMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[360px] rounded-xl border border-border bg-muted/40 flex items-center justify-center text-sm text-muted-foreground animate-pulse">
      Loading Patna Supply Mesh Map...
    </div>
  ),
});

export function MeshMap(props: {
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
  return <MeshMapInner {...props} />;
}
