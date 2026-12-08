export type FacilityType = 'DH' | 'SDH' | 'CHC' | 'PHC' | 'WAREHOUSE';

export type RiskLevel = 'CRITICAL' | 'HIGH' | 'WATCH' | 'SAFE';

export type ExpiryAction =
  | 'USE_FIRST'
  | 'TRANSFER_OUT'
  | 'RETURN_TO_SUPPLIER'
  | 'PRIORITISE_DISPENSING'
  | 'DONATE';

export type TransferStatus =
  | 'PROPOSED'
  | 'APPROVED'
  | 'REJECTED'
  | 'DISPATCHED'
  | 'RECEIVED';

export type UserRole =
  | 'PHARMACIST'
  | 'FACILITY_INCHARGE'
  | 'DISTRICT_HEALTH_OFFICER';

export interface Facility {
  id: string;
  name: string;
  shortName: string;
  type: FacilityType;
  block: string;
  lat: number;
  lng: number;
  populationServed: number;
  coldChainCapacityUnits: number;
  bedCount: number;
  contactOfficer: string;
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  category: string;
  unit: string;
  unitCostInr: number;
  coldChainRequired: boolean;
  leadTimeDays: number;
  leadTimeStdDays: number;
  safetyStockDays: number;
  shelfLifeDays: number;
  monsoonSensitive: boolean;
  orderingCostInr: number;
  holdingCostRate: number; // annual fraction of unit cost
}

export interface Batch {
  id: string;
  batchNo: string;
  facilityId: string;
  medicineId: string;
  quantity: number;
  expiryDate: string; // YYYY-MM-DD
  manufacturedDate: string; // YYYY-MM-DD
  receivedDate: string; // YYYY-MM-DD
  unitCostInr: number;
}

export interface ConsumptionRecord {
  date: string; // YYYY-MM-DD
  facilityId: string;
  medicineId: string;
  quantity: number;
  isOutbreakSpike?: boolean;
}

export interface DailyForecastPoint {
  date: string;
  dayOffset: number;
  predicted: number;
  p10: number;
  p90: number;
  projectedStock: number;
  projectedStockWithActions?: number;
}

export interface FeatureContribution {
  factor: string;
  impactPct: number; // positive increases shortage risk, negative reduces
  description: string;
}

export interface Forecast {
  facilityId: string;
  medicineId: string;
  currentStock: number;
  safetyStock: number;
  reorderPoint: number;
  avgDailyDemand: number;
  recent7DayAvg: number;
  baselineAvg: number;
  daysOfCover: number;
  hoursRemaining: number;
  projectedStockoutDate: string | null;
  riskLevel: RiskLevel;
  trendPct: number;
  seasonalityPct: number;
  surgePct: number;
  confidence: number;
  dailyForecast: DailyForecastPoint[];
  drivers: FeatureContribution[];
}

export interface ExpiryRiskItem {
  batchId: string;
  batchNo: string;
  facilityId: string;
  medicineId: string;
  currentQty: number;
  expiryDate: string;
  daysToExpiry: number;
  expectedConsumedBeforeExpiry: number;
  expectedToExpireUnused: number;
  wastageValueInr: number;
  recommendedAction: ExpiryAction;
  severity: RiskLevel;
  fefoRank: number;
}

export interface ConstraintChecks {
  donorSafetyStockOk: boolean;
  expiryOutlastsNeedOk: boolean;
  coldChainOk: boolean;
  capacityOk: boolean;
  distanceOk: boolean;
  allPassed: boolean;
  messages: string[];
}

export interface ScoreBreakdown {
  urgencyScore: number;
  expiryReliefScore: number;
  transportScore: number;
  safetyProtectionScore: number;
  totalScore: number;
}

export interface TransferProposal {
  id: string;
  medicineId: string;
  batchId: string;
  batchNo: string;
  batchExpiryDate: string;
  donorFacilityId: string;
  receiverFacilityId: string;
  quantity: number;
  maxAllowedQuantity: number;
  donorCurrentStock: number;
  donorSafetyStock: number;
  receiverCurrentStock: number;
  receiverDaysOfCoverBefore: number;
  receiverDaysOfCoverAfter: number;
  distanceKm: number;
  etaHours: number;
  transportCostInr: number;
  coldChainRequired: boolean;
  coldChainVehicleAssigned: boolean;
  vehicleCapacityUnits: number;
  stockoutAvoidedDays: number;
  wastagePreventedInr: number;
  confidenceScore: number;
  scoreBreakdown: ScoreBreakdown;
  constraintChecks: ConstraintChecks;
  status: TransferStatus;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  approvedRole?: UserRole;
  reason?: string;
}

export interface PurchaseRequest {
  id: string;
  medicineId: string;
  totalNetworkStock: number;
  inTransitUnits: number;
  avgNetworkDailyDemand: number;
  safetyStockUnits: number;
  reorderPointUnits: number;
  netDeficitBeforeTransfers: number;
  coveredByRedistributionUnits: number;
  uncoveredShortfallUnits: number;
  eoqQuantity: number;
  recommendedOrderQty: number;
  orderByDate: string;
  supplierLeadTimeDays: number;
  estimatedCostInr: number;
  priority: 'URGENT' | 'HIGH' | 'NORMAL';
  affectedFacilityIds: string[];
  status: 'RECOMMENDED' | 'GENERATED';
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actorRole: UserRole | 'SYSTEM';
  actorName: string;
  action: string;
  entityType: 'TRANSFER' | 'PROCUREMENT' | 'SIMULATION' | 'SCENARIO';
  entityId: string;
  details: string;
  reason?: string;
}

export interface Alert {
  id: string;
  timestamp: string;
  severity: Exclude<RiskLevel, 'SAFE'>;
  facilityId: string;
  medicineId: string;
  title: string;
  message: string;
  daysOfCover: number;
  acknowledged: boolean;
}

export interface SimulationParams {
  demandSurgePct: number; // -20 to +100
  supplierDelayDays: number; // 0 to 14
  outageFacilityId: string | null;
  outbreakBlock: string | null;
  timeMachineDays: number; // 0 to 30
  applyRecommendations: boolean;
}

export interface MeshHealthMetrics {
  score: number; // 0-100
  criticalCount: number;
  highCount: number;
  watchCount: number;
  safeCount: number;
  shortagesPrevented: number;
  wastageAvoidedInr: number;
  wastageAtRiskInr: number;
  surplusValueInr: number;
  patientsProtectedEst: number;
  openProposalsCount: number;
}

export type ScenarioMode = 'PATNA_DISTRICT' | 'JUDGE_DEMO';

export interface NetworkDataset {
  mode: ScenarioMode;
  referenceDate: string; // YYYY-MM-DD
  facilities: Facility[];
  medicines: Medicine[];
  batches: Batch[];
  consumptionHistory: ConsumptionRecord[];
  inTransitByMedicine: Record<string, number>;
}
