import type { SimulatorInstanceId, VmSizeKey } from "@/config/cloudRates";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";

export type DeploymentModel =
  | "Public Cloud"
  | "Private Cloud"
  | "Hybrid Cloud"
  | "Community Cloud";

export type WorkloadCategory =
  | "education"
  | "food-delivery"
  | "ecommerce"
  | "social"
  | "saas-tool"
  | "other";

export type WorkloadType =
  | "web-app"
  | "off-the-shelf"
  | "compute-intensive"
  | "shared-consortium"
  | "burst-api";

export type CostModelId =
  | "on-demand-iaas"
  | "reserved-iaas"
  | "paas"
  | "saas"
  | "on-premise";

export interface WorkloadInput {
  appName: string;
  description: string;
  users: number;
  category: WorkloadCategory;
  workloadType: WorkloadType;
  hourlyRps: number[]; // Length 24
  storageGB: number;
  dataTransferGB: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
}

export interface TriggeredRule {
  id: string;
  category: "service" | "deployment";
  target: ServiceModel | DeploymentModel;
  title: string;
  condition: string;
  reason: string;
  weight: number;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  confidence: "High" | "Medium" | "Balanced";
  headline: string;
  summary: string;
  whyRecommended: string[];
  advantages: string[];
  tradeOffs: string[];
  alternatives: {
    option: string;
    whenToChoose: string;
  }[];
  triggeredRules: TriggeredRule[];
  trafficProfile: {
    peakRps: number;
    avgRps: number;
    minRps: number;
    peakToAvgRatio: number;
    burstiness: "Steady" | "Moderate" | "Spiky" | "Extreme";
  };
}

export interface CostModelEstimate {
  id: CostModelId;
  label: string;
  shortLabel: string;
  serviceModel: ServiceModel | "On-Premise";
  description: string;
  computeCostINR: number;
  storageCostINR: number;
  transferCostINR: number;
  totalMonthlyCostINR: number;
  instanceDetail: string;
  selectedVmKey?: VmSizeKey;
  peakInstances: number;
  avgServingInstances: number;
  billedInstanceHours: number;
  assumptions: string[];
  upfrontCapexINR?: number;
  monthlyAmortizedCapexINR?: number;
  monthlyPowerUpkeepINR?: number;
  isCheapest: boolean;
  savingsVsMostExpensivePct: number;
  deltaVsCheapestINR: number;
}

export interface MixedIaasRecommendation {
  vmKey: VmSizeKey;
  vmLabel: string;
  reservedInstances: number;
  maxOnDemandInstances: number;
  reservedMonthlyCostINR: number;
  onDemandMonthlyCostINR: number;
  storageCostINR: number;
  transferCostINR: number;
  totalMonthlyCostINR: number;
  pureOnDemandTotalINR: number;
  pureReservedTotalINR: number;
  savingsVsPureOnDemandINR: number;
  savingsVsPureReservedINR: number;
  savingsPctVsBestPure: number;
  hourlyMix: {
    hour: number;
    required: number;
    reservedUsed: number;
    onDemandUsed: number;
  }[];
  candidates: {
    vmKey: VmSizeKey;
    reservedCount: number;
    computeCostINR: number;
  }[];
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeINR: number;
  onDemandIaasCumulativeINR: number;
  reservedIaasCumulativeINR: number;
  paasCumulativeINR: number;
  saasCumulativeINR: number;
}

export interface BreakEvenAnalysis {
  horizonMonths: number;
  onPremServers: number;
  upfrontCapexINR: number;
  points: BreakEvenPoint[];
  breakEvenMonths: {
    vsOnDemandIaas: number | null;
    vsReservedIaas: number | null;
    vsPaas: number | null;
    vsSaas: number | null;
  };
  assumptions: string[];
}

export interface ElasticityHourPoint {
  hour: number;
  hourLabel: string;
  rps: number;
  requiredInstances: number;
  servingInstances: number;
  bootingInstances: number;
  fixedInstances: number;
  effectiveCapacityRps: number;
  servingCapacityRps: number;
  overProvisionedElastic: number;
  overProvisionedFixed: number;
  shortfallInstances: number;
  isSlaBreach: boolean;
  elasticCostINR: number;
  fixedCostINR: number;
  utilizationPct: number;
  event: "Steady" | "Scale Up Queued" | "Scale Up Active" | "Scale Down" | "SLA Breach";
}

export interface ElasticitySimulationResult {
  instanceId: SimulatorInstanceId;
  instanceLabel: string;
  capacityRps: number;
  hourlyRateINR: number;
  targetUtilization: number;
  minInstances: number;
  scaleUpDelayHours: number;
  hours: ElasticityHourPoint[];
  summary: {
    peakRps: number;
    fixedInstances: number;
    maxRequiredInstances: number;
    slaBreachHours: number[];
    slaBreachCount: number;
    dailyElasticInstanceHours: number;
    dailyFixedInstanceHours: number;
    dailyElasticComputeINR: number;
    dailyFixedComputeINR: number;
    monthlyElasticComputeINR: number;
    monthlyFixedComputeINR: number;
    monthlySavingsINR: number;
    savingsPct: number;
    fixedWastePct: number;
    elasticWastePct: number;
    overProvisionedFixedHours: number;
    overProvisionedElasticHours: number;
  };
  policyNotes: string[];
}

export interface EstimateResponse {
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  costComparison: CostModelEstimate[];
  cheapestModel: CostModelEstimate;
  mostExpensiveModel: CostModelEstimate;
  iaasSizeComparison: {
    vmKey: VmSizeKey;
    label: string;
    onDemandComputeINR: number;
    reservedComputeINR: number;
    peakInstances: number;
    slaBreachHours: number;
  }[];
  elasticity: ElasticitySimulationResult;
  mixedIaas: MixedIaasRecommendation;
  breakEven: BreakEvenAnalysis;
  calculatedAt: string;
}

export interface SavedScenarioRecord {
  id: string;
  name: string;
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  costComparison: CostModelEstimate[];
  elasticity: ElasticitySimulationResult;
  createdAt: string;
  updatedAt: string;
}
