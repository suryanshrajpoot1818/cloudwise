import { SYSTEM_PARAMETERS } from "@/config/cloudRates";
import {
  calculateBreakEvenAnalysis,
  calculateCostComparison,
  calculateMixedIaasOptimization,
} from "@/lib/calculations/costEngine";
import { runElasticitySimulation, type ElasticityOptions } from "@/lib/elasticity/simulator";
import { generateRecommendation } from "@/lib/recommendations/engine";
import type { EstimateResponse, WorkloadInput } from "@/types/cloudwise";

/**
 * Unified orchestration pipeline used by POST /api/estimate, saved scenarios,
 * and client-side instant previews. Guarantees identical math everywhere.
 */
export function buildFullEstimate(
  workload: WorkloadInput,
  simulationOptions: ElasticityOptions = {}
): EstimateResponse {
  const targetUtilization =
    simulationOptions.targetUtilization ?? SYSTEM_PARAMETERS.targetUtilization;
  const minInstances = simulationOptions.minInstances ?? SYSTEM_PARAMETERS.minInstances;
  const scaleUpDelayHours =
    simulationOptions.scaleUpDelayHours ?? SYSTEM_PARAMETERS.scaleUpDelayHours;

  const recommendation = generateRecommendation(workload);

  const costResult = calculateCostComparison(workload, {
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
  });

  // Pick a smart default simulator instance aligned with the recommendation or cheapest VM
  const defaultInstanceId =
    simulationOptions.instanceId ??
    (recommendation.serviceModel === "PaaS" ? "paas" : costResult.bestOnDemandVm.vmKey);

  const elasticity = runElasticitySimulation(workload.hourlyRps, {
    instanceId: defaultInstanceId,
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
  });

  const mixedIaas = calculateMixedIaasOptimization(workload, costResult.iaasSizes);
  const breakEven = calculateBreakEvenAnalysis(costResult.estimates);

  return {
    workload,
    recommendation,
    costComparison: costResult.estimates,
    cheapestModel: costResult.cheapest,
    mostExpensiveModel: costResult.mostExpensive,
    iaasSizeComparison: costResult.iaasSizes.map((s) => ({
      vmKey: s.vmKey,
      label: s.label,
      onDemandComputeINR: s.onDemandComputeINR,
      reservedComputeINR: s.reservedComputeINR,
      peakInstances: s.peakInstances,
      slaBreachHours: s.slaBreachHours,
    })),
    elasticity,
    mixedIaas,
    breakEven,
    calculatedAt: new Date().toISOString(),
  };
}
