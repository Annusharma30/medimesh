'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AuditEvent,
  NetworkDataset,
  ScenarioMode,
  SimulationParams,
  TransferProposal,
  TransferStatus,
  UserRole,
} from '@/types';
import { loadDataset } from '@/data/seed';
import { DEFAULT_SIMULATION_PARAMS } from '@/lib/forecast';
import { ComputedMeshState, runMeshPipeline } from '@/lib/simulation';
import { validateTransferConstraints } from '@/lib/optimizer';
import { diffDays, haversineKm } from '@/lib/utils';

type ProposalOverride = Pick<
  TransferProposal,
  'status' | 'quantity' | 'approvedBy' | 'approvedRole' | 'reason' | 'updatedAt'
>;

export interface ToastItem {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'INFO';
  title: string;
  message: string;
}

interface MeshContextValue {
  scenarioMode: ScenarioMode;
  switchScenario: (mode: ScenarioMode) => void;
  dataset: NetworkDataset;
  mesh: ComputedMeshState;
  baselineMesh: ComputedMeshState;
  simParams: SimulationParams;
  setSimParams: React.Dispatch<React.SetStateAction<SimulationParams>>;
  resetSimulation: () => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  canApproveTransfers: boolean;
  selectedFacilityId: string;
  setSelectedFacilityId: (id: string) => void;
  selectedMedicineId: string;
  setSelectedMedicineId: (id: string) => void;
  selectedProposalId: string | null;
  setSelectedProposalId: (id: string | null) => void;
  updateProposalQuantity: (proposalId: string, newQty: number) => void;
  transitionProposalStatus: (
    proposalId: string,
    newStatus: TransferStatus,
    reason?: string
  ) => { ok: boolean; error?: string };
  generatedPOIds: Record<string, boolean>;
  generatePurchaseRequest: (prId: string) => void;
  auditLog: AuditEvent[];
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  askOpen: boolean;
  setAskOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const ROLE_NAMES: Record<UserRole, string> = {
  PHARMACIST: 'R. Mishra (Store Pharmacist)',
  FACILITY_INCHARGE: 'Dr. Vivek Kumar (Facility In-charge)',
  DISTRICT_HEALTH_OFFICER: 'Dr. A. K. Jha (District Health Officer)',
};

const MeshContext = createContext<MeshContextValue | null>(null);

export function MeshProvider({ children }: { children: React.ReactNode }) {
  const [scenarioMode, setScenarioMode] = useState<ScenarioMode>('PATNA_DISTRICT');
  const [simParams, setSimParams] = useState<SimulationParams>(
    DEFAULT_SIMULATION_PARAMS
  );
  const [proposalOverrides, setProposalOverrides] = useState<
    Record<string, ProposalOverride>
  >({});
  const [generatedPOIds, setGeneratedPOIds] = useState<Record<string, boolean>>({});
  const [role, setRoleState] = useState<UserRole>('DISTRICT_HEALTH_OFFICER');
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [commandOpen, setCommandOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);

  const dataset = useMemo(() => loadDataset(scenarioMode), [scenarioMode]);

  const [selectedFacilityId, setSelectedFacilityId] = useState<string>(
    'fac-phc-danapur'
  );
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>(
    'med-oxytocin'
  );
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(
    null
  );

  const baselineMesh = useMemo(
    () =>
      runMeshPipeline({
        dataset,
        simParams: DEFAULT_SIMULATION_PARAMS,
      }),
    [dataset]
  );

  const mesh = useMemo(
    () =>
      runMeshPipeline({
        dataset,
        simParams,
        proposalOverrides,
      }),
    [dataset, simParams, proposalOverrides]
  );

  const [auditLog, setAuditLog] = useState<AuditEvent[]>(() => [
    {
      id: 'AUD-001',
      timestamp: '2026-12-06T08:00:00Z',
      actorRole: 'SYSTEM',
      actorName: 'MediMesh Optimizer',
      action: 'GENERATED_PROPOSALS',
      entityType: 'SIMULATION',
      entityId: 'PATNA-MESH',
      details:
        'Computed 12-month Holt-Winters demand forecasts, FEFO expiry risks, and redistribution proposals across 11 Patna nodes.',
    },
  ]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Global Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Emit an initial live alert toast on mount & scenario switch
  useEffect(() => {
    const topAlert = mesh.alerts[0];
    if (topAlert) {
      setToasts([
        {
          id: `init-${scenarioMode}`,
          severity: topAlert.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
          title: topAlert.title,
          message: topAlert.message,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioMode]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((d) => !d);
  }, []);

  const canApproveTransfers =
    role === 'FACILITY_INCHARGE' || role === 'DISTRICT_HEALTH_OFFICER';

  const setRole = useCallback(
    (newRole: UserRole) => {
      setRoleState(newRole);
      pushToast({
        severity: 'INFO',
        title: 'Active Role Switched',
        message: `Signed in as ${ROLE_NAMES[newRole]}.`,
      });
    },
    [pushToast]
  );

  const switchScenario = useCallback(
    (mode: ScenarioMode) => {
      setScenarioMode(mode);
      setSimParams(DEFAULT_SIMULATION_PARAMS);
      setProposalOverrides({});
      setGeneratedPOIds({});
      setSelectedProposalId(null);

      if (mode === 'JUDGE_DEMO') {
        setSelectedFacilityId('fac-a');
        setSelectedMedicineId('med-x');
      } else {
        setSelectedFacilityId('fac-phc-danapur');
        setSelectedMedicineId('med-oxytocin');
      }

      setAuditLog((prev) => [
        {
          id: `AUD-${String(prev.length + 1).padStart(3, '0')}`,
          timestamp: new Date().toISOString(),
          actorRole: role,
          actorName: ROLE_NAMES[role],
          action: 'LOADED_SCENARIO',
          entityType: 'SCENARIO',
          entityId: mode,
          details:
            mode === 'JUDGE_DEMO'
              ? 'Loaded Judge Demo Scenario: Facility A/B/C × Medicine X/Y/Z (A=5/80/20, B=100/10/15, C=20/15/120).'
              : 'Loaded full Patna District Health System network (11 facilities, 12 essential medicines).',
        },
        ...prev,
      ]);
    },
    [role]
  );

  const resetSimulation = useCallback(() => {
    setSimParams(DEFAULT_SIMULATION_PARAMS);
    pushToast({
      severity: 'INFO',
      title: 'What-If Lab Reset',
      message: 'Restored baseline forecast and Time Machine Day 0.',
    });
  }, [pushToast]);

  const updateProposalQuantity = useCallback(
    (proposalId: string, newQty: number) => {
      const proposal = mesh.proposals.find((p) => p.id === proposalId);
      if (!proposal) return;
      const sanitized = Math.max(1, Math.round(newQty));
      setProposalOverrides((prev) => ({
        ...prev,
        [proposalId]: {
          status: prev[proposalId]?.status ?? proposal.status,
          quantity: sanitized,
          approvedBy: prev[proposalId]?.approvedBy,
          approvedRole: prev[proposalId]?.approvedRole,
          reason: prev[proposalId]?.reason,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    [mesh.proposals]
  );

  const transitionProposalStatus = useCallback(
    (
      proposalId: string,
      newStatus: TransferStatus,
      reason?: string
    ): { ok: boolean; error?: string } => {
      const proposal = mesh.proposals.find((p) => p.id === proposalId);
      if (!proposal) return { ok: false, error: 'Proposal not found.' };

      if (
        (newStatus === 'APPROVED' || newStatus === 'REJECTED') &&
        !canApproveTransfers
      ) {
        return {
          ok: false,
          error:
            'Only Facility In-charge or District Health Officer can approve or reject transfers.',
        };
      }

      if (newStatus === 'APPROVED') {
        const donor = dataset.facilities.find(
          (f) => f.id === proposal.donorFacilityId
        );
        const receiver = dataset.facilities.find(
          (f) => f.id === proposal.receiverFacilityId
        );
        const med = dataset.medicines.find((m) => m.id === proposal.medicineId);
        const batch = dataset.batches.find((b) => b.id === proposal.batchId);
        const recFc = mesh.forecasts.find(
          (f) =>
            f.facilityId === proposal.receiverFacilityId &&
            f.medicineId === proposal.medicineId
        );

        if (donor && receiver && med && batch && recFc) {
          const checks = validateTransferConstraints({
            quantity: proposal.quantity,
            donorCurrentStock: proposal.donorCurrentStock,
            donorSafetyStock: proposal.donorSafetyStock,
            batchQuantity: batch.quantity,
            batchDaysToExpiry: diffDays(dataset.referenceDate, batch.expiryDate),
            receiverDaysOfCoverBefore: proposal.receiverDaysOfCoverBefore,
            receiverDailyDemand: recFc.avgDailyDemand,
            distanceKm: haversineKm(
              donor.lat,
              donor.lng,
              receiver.lat,
              receiver.lng
            ),
            coldChainRequired: med.coldChainRequired,
            coldChainVehicleAssigned: proposal.coldChainVehicleAssigned,
            receiverColdChainCapacity: receiver.coldChainCapacityUnits,
          });

          if (!checks.allPassed) {
            return {
              ok: false,
              error: checks.messages.join(' '),
            };
          }
        }
      }

      const now = new Date().toISOString();
      setProposalOverrides((prev) => ({
        ...prev,
        [proposalId]: {
          status: newStatus,
          quantity: prev[proposalId]?.quantity ?? proposal.quantity,
          approvedBy: ROLE_NAMES[role],
          approvedRole: role,
          reason: reason ?? prev[proposalId]?.reason,
          updatedAt: now,
        },
      }));

      const medName =
        dataset.medicines.find((m) => m.id === proposal.medicineId)?.name ??
        proposal.medicineId;
      const donorName =
        dataset.facilities.find((f) => f.id === proposal.donorFacilityId)
          ?.shortName ?? proposal.donorFacilityId;
      const recName =
        dataset.facilities.find((f) => f.id === proposal.receiverFacilityId)
          ?.shortName ?? proposal.receiverFacilityId;

      setAuditLog((prev) => [
        {
          id: `AUD-${String(prev.length + 1).padStart(3, '0')}`,
          timestamp: now,
          actorRole: role,
          actorName: ROLE_NAMES[role],
          action: `TRANSFER_${newStatus}`,
          entityType: 'TRANSFER',
          entityId: proposalId,
          details: `${donorName} → ${recName}: ${proposal.quantity} units of ${medName} (Batch ${proposal.batchNo}).`,
          reason,
        },
        ...prev,
      ]);

      pushToast({
        severity: newStatus === 'REJECTED' ? 'HIGH' : 'INFO',
        title: `${proposalId} ${newStatus}`,
        message: `${proposal.quantity} units of ${medName}: ${donorName} → ${recName}.`,
      });

      return { ok: true };
    },
    [canApproveTransfers, dataset, mesh.forecasts, mesh.proposals, pushToast, role]
  );

  const generatePurchaseRequest = useCallback(
    (prId: string) => {
      const pr = mesh.procurement.find((p) => p.id === prId);
      if (!pr) return;
      const medName =
        dataset.medicines.find((m) => m.id === pr.medicineId)?.name ??
        pr.medicineId;
      setGeneratedPOIds((prev) => ({ ...prev, [prId]: true }));
      setAuditLog((prev) => [
        {
          id: `AUD-${String(prev.length + 1).padStart(3, '0')}`,
          timestamp: new Date().toISOString(),
          actorRole: role,
          actorName: ROLE_NAMES[role],
          action: 'GENERATED_PURCHASE_REQUEST',
          entityType: 'PROCUREMENT',
          entityId: prId,
          details: `Purchase Request for ${pr.recommendedOrderQty} units of ${medName} (Order by ${pr.orderByDate}).`,
        },
        ...prev,
      ]);
      pushToast({
        severity: 'INFO',
        title: `Purchase Request ${prId} Created`,
        message: `${pr.recommendedOrderQty} units of ${medName} queued for CMS order.`,
      });
    },
    [dataset.medicines, mesh.procurement, pushToast, role]
  );

  const value: MeshContextValue = {
    scenarioMode,
    switchScenario,
    dataset,
    mesh,
    baselineMesh,
    simParams,
    setSimParams,
    resetSimulation,
    role,
    setRole,
    canApproveTransfers,
    selectedFacilityId,
    setSelectedFacilityId,
    selectedMedicineId,
    setSelectedMedicineId,
    selectedProposalId,
    setSelectedProposalId,
    updateProposalQuantity,
    transitionProposalStatus,
    generatedPOIds,
    generatePurchaseRequest,
    auditLog,
    toasts,
    dismissToast,
    pushToast,
    darkMode,
    toggleDarkMode,
    commandOpen,
    setCommandOpen,
    askOpen,
    setAskOpen,
  };

  return <MeshContext.Provider value={value}>{children}</MeshContext.Provider>;
}

export function useMesh() {
  const ctx = useContext(MeshContext);
  if (!ctx) throw new Error('useMesh must be used inside MeshProvider');
  return ctx;
}
