import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMETERS,
  type VmSizeKey,
} from "@/config/cloudRates";
import { roundMoney } from "@/lib/format";
import { calculateRequiredInstances, runElasticitySimulation } from "@/lib/elasticity/simulator";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostModelEstimate,
  MixedIaasRecommendation,
  WorkloadInput,
} from "@/types/cloudwise";

export interface IaasSizeResult {
  vmKey: VmSizeKey;
  label: string;
  hourlyRateINR: number;
  capacityRps: number;
  onDemandComputeINR: number;
  reservedComputeINR: number;
  peakInstances: number;
  avgServingInstances: number;
  billedElasticHoursMonthly: number;
  slaBreachHours: number;
  dailyRequired: number[];
  dailyServing: number[];
}

export function evaluateIaasSizes(
  hourlyRps: number[],
  targetUtilization: number = SYSTEM_PARAMETERS.targetUtilization,
  minInstances: number = SYSTEM_PARAMETERS.minInstances,
  scaleUpDelayHours: number = SYSTEM_PARAMETERS.scaleUpDelayHours
): IaasSizeResult[] {
  const keys: VmSizeKey[] = ["small", "medium", "large"];

  return keys.map((vmKey) => {
    const spec = ABES_CLOUD_RATE_CARD.iaasVms[vmKey];
    const sim = runElasticitySimulation(hourlyRps, {
      instanceId: vmKey,
      targetUtilization,
      minInstances,
      scaleUpDelayHours,
    });

    const peakInstances = sim.summary.maxRequiredInstances;
    const reservedHourlyRate =
      spec.hourlyRateINR * (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountRate);
    const reservedComputeINR = roundMoney(
      peakInstances * reservedHourlyRate * ABES_CLOUD_RATE_CARD.reservedIaas.billedHoursPerMonth
    );

    return {
      vmKey,
      label: spec.label,
      hourlyRateINR: spec.hourlyRateINR,
      capacityRps: spec.capacityRps,
      onDemandComputeINR: sim.summary.monthlyElasticComputeINR,
      reservedComputeINR,
      peakInstances,
      avgServingInstances: roundMoney(sim.summary.dailyElasticInstanceHours / 24),
      billedElasticHoursMonthly:
        sim.summary.dailyElasticInstanceHours * ABES_CLOUD_RATE_CARD.daysPerMonth,
      slaBreachHours: sim.summary.slaBreachCount,
      dailyRequired: sim.hours.map((h) => h.requiredInstances),
      dailyServing: sim.hours.map((h) => h.servingInstances),
    };
  });
}

export function calculateCostComparison(
  workload: WorkloadInput,
  options: {
    targetUtilization?: number;
    minInstances?: number;
    scaleUpDelayHours?: number;
  } = {}
): {
  estimates: CostModelEstimate[];
  cheapest: CostModelEstimate;
  mostExpensive: CostModelEstimate;
  iaasSizes: IaasSizeResult[];
  bestOnDemandVm: IaasSizeResult;
  bestReservedVm: IaasSizeResult;
} {
  const targetUtilization = options.targetUtilization ?? SYSTEM_PARAMETERS.targetUtilization;
  const minInstances = options.minInstances ?? SYSTEM_PARAMETERS.minInstances;
  const scaleUpDelayHours = options.scaleUpDelayHours ?? SYSTEM_PARAMETERS.scaleUpDelayHours;

  const storageCostINR = roundMoney(
    Math.max(0, workload.storageGB) * ABES_CLOUD_RATE_CARD.storage.monthlyPerGBINR
  );
  const transferCostINR = roundMoney(
    Math.max(0, workload.dataTransferGB) * ABES_CLOUD_RATE_CARD.dataTransferOut.perGBINR
  );

  // 1. Evaluate all IaaS VM sizes
  const iaasSizes = evaluateIaasSizes(
    workload.hourlyRps,
    targetUtilization,
    minInstances,
    scaleUpDelayHours
  );

  const bestOnDemandVm = [...iaasSizes].sort(
    (a, b) => a.onDemandComputeINR - b.onDemandComputeINR || a.capacityRps - b.capacityRps
  )[0];

  const bestReservedVm = [...iaasSizes].sort(
    (a, b) => a.reservedComputeINR - b.reservedComputeINR || a.capacityRps - b.capacityRps
  )[0];

  // 2. PaaS elastic simulation (₹6/hr, 150 RPS, scales 1 instance at a time)
  const paasSim = runElasticitySimulation(workload.hourlyRps, {
    instanceId: "paas",
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
  });

  // 3. SaaS subscription (₹150/user/month, unlimited capacity)
  const saasComputeINR = roundMoney(
    Math.max(1, workload.users) * ABES_CLOUD_RATE_CARD.saas.monthlyPerUserINR
  );

  // 4. On-Premise servers (VM Large equiv: 400 RPS, ₹2,40,000 / 36 + ₹3,000 upkeep)
  const peakRps = Math.max(...workload.hourlyRps, 0);
  const onPremServers = calculateRequiredInstances(
    peakRps,
    ABES_CLOUD_RATE_CARD.onPremise.capacityRps,
    targetUtilization,
    minInstances
  );
  const monthlyAmortizedCapexINR = roundMoney(
    onPremServers * ABES_CLOUD_RATE_CARD.onPremise.monthlyAmortizedHardwareINR
  );
  const monthlyPowerUpkeepINR = roundMoney(
    onPremServers * ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepINR
  );
  const onPremComputeINR = roundMoney(monthlyAmortizedCapexINR + monthlyPowerUpkeepINR);
  const upfrontCapexINR = roundMoney(
    onPremServers * ABES_CLOUD_RATE_CARD.onPremise.oneTimeHardwareCostINR
  );

  const raw: Omit<
    CostModelEstimate,
    "isCheapest" | "savingsVsMostExpensivePct" | "deltaVsCheapestINR"
  >[] = [
    {
      id: "on-demand-iaas",
      label: "On-Demand IaaS",
      shortLabel: "On-Demand",
      serviceModel: "IaaS",
      description: `Elastic hourly scaling using ${bestOnDemandVm.label} instances across 30 days (720 hours).`,
      computeCostINR: bestOnDemandVm.onDemandComputeINR,
      storageCostINR,
      transferCostINR,
      totalMonthlyCostINR: roundMoney(
        bestOnDemandVm.onDemandComputeINR + storageCostINR + transferCostINR
      ),
      instanceDetail: `${bestOnDemandVm.label} · ${bestOnDemandVm.peakInstances} peak / ${bestOnDemandVm.avgServingInstances} avg`,
      selectedVmKey: bestOnDemandVm.vmKey,
      peakInstances: bestOnDemandVm.peakInstances,
      avgServingInstances: bestOnDemandVm.avgServingInstances,
      billedInstanceHours: bestOnDemandVm.billedElasticHoursMonthly,
      assumptions: [
        `Evaluated VM Small, Medium, and Large; selected ${bestOnDemandVm.label} as lowest total on-demand compute.`,
        `Elastic 24-hour curve repeated over ${ABES_CLOUD_RATE_CARD.daysPerMonth} days with ${scaleUpDelayHours}h scale-up delay.`,
        `Minimum ${minInstances} instance active every hour at ${(targetUtilization * 100).toFixed(0)}% target utilization.`,
      ],
    },
    {
      id: "reserved-iaas",
      label: "Reserved IaaS",
      shortLabel: "Reserved",
      serviceModel: "IaaS",
      description: `40% discounted ${bestReservedVm.label} capacity reserved for all 720 hours/month.`,
      computeCostINR: bestReservedVm.reservedComputeINR,
      storageCostINR,
      transferCostINR,
      totalMonthlyCostINR: roundMoney(
        bestReservedVm.reservedComputeINR + storageCostINR + transferCostINR
      ),
      instanceDetail: `${bestReservedVm.label} · ${bestReservedVm.peakInstances} × 720 hrs (-40%)`,
      selectedVmKey: bestReservedVm.vmKey,
      peakInstances: bestReservedVm.peakInstances,
      avgServingInstances: bestReservedVm.peakInstances,
      billedInstanceHours: bestReservedVm.peakInstances * ABES_CLOUD_RATE_CARD.hoursPerMonth,
      assumptions: [
        `Sized for peak load (${bestReservedVm.peakInstances} × ${bestReservedVm.label}) so zero traffic spikes breach SLA.`,
        `40% reserved discount applied across all ${ABES_CLOUD_RATE_CARD.hoursPerMonth} monthly hours regardless of idle time.`,
        `Effective hourly rate: ₹${roundMoney(bestReservedVm.hourlyRateINR * 0.6)}/instance-hour.`,
      ],
    },
    {
      id: "paas",
      label: "PaaS App Platform",
      shortLabel: "PaaS",
      serviceModel: "PaaS",
      description: "Managed application instances (₹6/hr, 150 RPS) scaling one unit at a time.",
      computeCostINR: paasSim.summary.monthlyElasticComputeINR,
      storageCostINR,
      transferCostINR,
      totalMonthlyCostINR: roundMoney(
        paasSim.summary.monthlyElasticComputeINR + storageCostINR + transferCostINR
      ),
      instanceDetail: `PaaS · ${paasSim.summary.maxRequiredInstances} peak / ${roundMoney(
        paasSim.summary.dailyElasticInstanceHours / 24
      )} avg`,
      peakInstances: paasSim.summary.maxRequiredInstances,
      avgServingInstances: roundMoney(paasSim.summary.dailyElasticInstanceHours / 24),
      billedInstanceHours:
        paasSim.summary.dailyElasticInstanceHours * ABES_CLOUD_RATE_CARD.daysPerMonth,
      assumptions: [
        "Managed runtime eliminates OS patching, load balancer wiring, and manual AMI maintenance.",
        `Single-instance increments at ₹${ABES_CLOUD_RATE_CARD.paas.hourlyRateINR}/hr with ${ABES_CLOUD_RATE_CARD.paas.capacityRps} RPS capacity.`,
        `Follows the same ${scaleUpDelayHours}h scale-up delay and ${(targetUtilization * 100).toFixed(0)}% utilization ceiling.`,
      ],
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      shortLabel: "SaaS",
      serviceModel: "SaaS",
      description: `Per-seat model at ₹${ABES_CLOUD_RATE_CARD.saas.monthlyPerUserINR}/user/month with unlimited traffic capacity.`,
      computeCostINR: saasComputeINR,
      storageCostINR,
      transferCostINR,
      totalMonthlyCostINR: roundMoney(saasComputeINR + storageCostINR + transferCostINR),
      instanceDetail: `${workload.users.toLocaleString("en-IN")} seats · Unlimited RPS`,
      peakInstances: 0,
      avgServingInstances: 0,
      billedInstanceHours: 0,
      assumptions: [
        `Flat ₹${ABES_CLOUD_RATE_CARD.saas.monthlyPerUserINR} per active user/month with zero capacity-planning or SLA scaling breaches.`,
        "Storage (₹2/GB) and egress (₹5/GB) are kept uniform across all 5 models per the ABES rate card for apples-to-apples comparison.",
        "Only viable if an off-the-shelf product satisfies your business requirements.",
      ],
    },
    {
      id: "on-premise",
      label: "On-Premise Servers",
      shortLabel: "On-Premise",
      serviceModel: "On-Premise",
      description: `Dedicated VM Large–equivalent servers amortized over 36 months plus power & upkeep.`,
      computeCostINR: onPremComputeINR,
      storageCostINR,
      transferCostINR,
      totalMonthlyCostINR: roundMoney(onPremComputeINR + storageCostINR + transferCostINR),
      instanceDetail: `${onPremServers} server${onPremServers > 1 ? "s" : ""} · 400 RPS each`,
      peakInstances: onPremServers,
      avgServingInstances: onPremServers,
      billedInstanceHours: onPremServers * ABES_CLOUD_RATE_CARD.hoursPerMonth,
      upfrontCapexINR,
      monthlyAmortizedCapexINR,
      monthlyPowerUpkeepINR,
      assumptions: [
        `Each server equals 1 VM Large (400 RPS), requiring ${onPremServers} server${onPremServers > 1 ? "s" : ""} for peak RPS ${Math.round(peakRps)}.`,
        `Hardware cost ₹${ABES_CLOUD_RATE_CARD.onPremise.oneTimeHardwareCostINR.toLocaleString("en-IN")}/server amortized over ${ABES_CLOUD_RATE_CARD.onPremise.amortizationMonths} months (₹${roundMoney(ABES_CLOUD_RATE_CARD.onPremise.monthlyAmortizedHardwareINR).toLocaleString("en-IN")}/mo each).`,
        `Includes ₹${ABES_CLOUD_RATE_CARD.onPremise.monthlyPowerAndUpkeepINR.toLocaleString("en-IN")}/mo power & upkeep per server. Excludes sysadmin salaries & datacenter floor lease.`,
      ],
    },
  ];

  const minTotal = Math.min(...raw.map((e) => e.totalMonthlyCostINR));
  const maxTotal = Math.max(...raw.map((e) => e.totalMonthlyCostINR));

  const estimates: CostModelEstimate[] = raw.map((item) => {
    const isCheapest = item.totalMonthlyCostINR === minTotal;
    const savingsVsMostExpensivePct =
      maxTotal > 0 ? roundMoney(((maxTotal - item.totalMonthlyCostINR) / maxTotal) * 100) : 0;
    const deltaVsCheapestINR = roundMoney(item.totalMonthlyCostINR - minTotal);

    return {
      ...item,
      isCheapest,
      savingsVsMostExpensivePct,
      deltaVsCheapestINR,
    };
  });

  const cheapest =
    estimates.find((e) => e.isCheapest) ??
    [...estimates].sort((a, b) => a.totalMonthlyCostINR - b.totalMonthlyCostINR)[0];
  const mostExpensive = [...estimates].sort(
    (a, b) => b.totalMonthlyCostINR - a.totalMonthlyCostINR
  )[0];

  return {
    estimates,
    cheapest,
    mostExpensive,
    iaasSizes,
    bestOnDemandVm,
    bestReservedVm,
  };
}

/**
 * BONUS B: Mixed Reserved + On-Demand IaaS Optimizer
 * Sweeps VM sizes and reserved instance counts from 0..peakRequired to find
 * the globally lowest monthly compute cost while covering every hour.
 */
export function calculateMixedIaasOptimization(
  workload: WorkloadInput,
  iaasSizes?: IaasSizeResult[]
): MixedIaasRecommendation {
  const sizes = iaasSizes ?? evaluateIaasSizes(workload.hourlyRps);
  const storageCostINR = roundMoney(
    Math.max(0, workload.storageGB) * ABES_CLOUD_RATE_CARD.storage.monthlyPerGBINR
  );
  const transferCostINR = roundMoney(
    Math.max(0, workload.dataTransferGB) * ABES_CLOUD_RATE_CARD.dataTransferOut.perGBINR
  );

  let best: {
    size: IaasSizeResult;
    reservedCount: number;
    reservedCompute: number;
    onDemandCompute: number;
    totalCompute: number;
    maxOnDemand: number;
  } | null = null;

  const candidates: MixedIaasRecommendation["candidates"] = [];

  for (const size of sizes) {
    const reservedRate =
      size.hourlyRateINR * (1 - ABES_CLOUD_RATE_CARD.reservedIaas.discountRate);

    for (let reservedCount = 0; reservedCount <= size.peakInstances; reservedCount++) {
      const reservedCompute =
        reservedCount * reservedRate * ABES_CLOUD_RATE_CARD.reservedIaas.billedHoursPerMonth;

      let dailyOnDemandCost = 0;
      let maxOnDemand = 0;

      for (const req of size.dailyRequired) {
        const overflow = Math.max(0, req - reservedCount);
        if (overflow > maxOnDemand) maxOnDemand = overflow;
        dailyOnDemandCost += overflow * size.hourlyRateINR;
      }

      const onDemandCompute = dailyOnDemandCost * ABES_CLOUD_RATE_CARD.daysPerMonth;
      const totalCompute = reservedCompute + onDemandCompute;

      candidates.push({
        vmKey: size.vmKey,
        reservedCount,
        computeCostINR: roundMoney(totalCompute),
      });

      if (!best || totalCompute < best.totalCompute) {
        best = {
          size,
          reservedCount,
          reservedCompute,
          onDemandCompute,
          totalCompute,
          maxOnDemand,
        };
      }
    }
  }

  const chosen = best!;
  // Compare apples-to-apples against full-capacity (required) pure On-Demand and pure Reserved
  const bestPureOnDemand = Math.min(
    ...sizes.map(
      (s) =>
        s.dailyRequired.reduce((sum, req) => sum + req * s.hourlyRateINR, 0) *
        ABES_CLOUD_RATE_CARD.daysPerMonth
    )
  );
  const bestPureReserved = Math.min(...sizes.map((s) => s.reservedComputeINR));

  const pureOnDemandTotalINR = roundMoney(bestPureOnDemand + storageCostINR + transferCostINR);
  const pureReservedTotalINR = roundMoney(bestPureReserved + storageCostINR + transferCostINR);
  const totalMonthlyCostINR = roundMoney(chosen.totalCompute + storageCostINR + transferCostINR);

  const savingsVsPureOnDemandINR = roundMoney(pureOnDemandTotalINR - totalMonthlyCostINR);
  const savingsVsPureReservedINR = roundMoney(pureReservedTotalINR - totalMonthlyCostINR);
  const bestPureTotal = Math.min(pureOnDemandTotalINR, pureReservedTotalINR);
  const savingsPctVsBestPure =
    bestPureTotal > 0 ? roundMoney(((bestPureTotal - totalMonthlyCostINR) / bestPureTotal) * 100) : 0;

  return {
    vmKey: chosen.size.vmKey,
    vmLabel: chosen.size.label,
    reservedInstances: chosen.reservedCount,
    maxOnDemandInstances: chosen.maxOnDemand,
    reservedMonthlyCostINR: roundMoney(chosen.reservedCompute),
    onDemandMonthlyCostINR: roundMoney(chosen.onDemandCompute),
    storageCostINR,
    transferCostINR,
    totalMonthlyCostINR,
    pureOnDemandTotalINR,
    pureReservedTotalINR,
    savingsVsPureOnDemandINR,
    savingsVsPureReservedINR,
    savingsPctVsBestPure: Math.max(0, savingsPctVsBestPure),
    hourlyMix: chosen.size.dailyRequired.map((req, hour) => ({
      hour,
      required: req,
      reservedUsed: Math.min(req, chosen.reservedCount),
      onDemandUsed: Math.max(0, req - chosen.reservedCount),
    })),
    candidates: candidates
      .filter((c) => c.vmKey === chosen.size.vmKey)
      .sort((a, b) => a.reservedCount - b.reservedCount),
  };
}

/**
 * BONUS A: Break-Even Analysis (Cumulative cost from Month 0 to Month 48)
 * Models On-Premise with upfront CapEx at Month 0 + monthly power/upkeep + storage + transfer,
 * compared against monthly cloud OpEx models starting at ₹0.
 */
export function calculateBreakEvenAnalysis(
  estimates: CostModelEstimate[],
  horizonMonths: number = SYSTEM_PARAMETERS.breakEvenHorizonMonths
): BreakEvenAnalysis {
  const byId = Object.fromEntries(estimates.map((e) => [e.id, e])) as Record<
    CostModelEstimate["id"],
    CostModelEstimate
  >;

  const onPrem = byId["on-premise"];
  const onDemand = byId["on-demand-iaas"];
  const reserved = byId["reserved-iaas"];
  const paas = byId["paas"];
  const saas = byId["saas"];

  const upfrontCapexINR = onPrem.upfrontCapexINR ?? 0;
  const onPremMonthlyRunningINR =
    (onPrem.monthlyPowerUpkeepINR ?? 0) + onPrem.storageCostINR + onPrem.transferCostINR;

  const points: BreakEvenPoint[] = [];

  for (let month = 0; month <= horizonMonths; month++) {
    points.push({
      month,
      onPremiseCumulativeINR: roundMoney(upfrontCapexINR + month * onPremMonthlyRunningINR),
      onDemandIaasCumulativeINR: roundMoney(month * onDemand.totalMonthlyCostINR),
      reservedIaasCumulativeINR: roundMoney(month * reserved.totalMonthlyCostINR),
      paasCumulativeINR: roundMoney(month * paas.totalMonthlyCostINR),
      saasCumulativeINR: roundMoney(month * saas.totalMonthlyCostINR),
    });
  }

  const solveBreakEven = (cloudMonthly: number): number | null => {
    const monthlySavings = cloudMonthly - onPremMonthlyRunningINR;
    if (monthlySavings <= 0) return null; // Cloud stays cheaper every month
    const month = upfrontCapexINR / monthlySavings;
    return month <= 120 ? roundMoney(month) : null;
  };

  return {
    horizonMonths,
    onPremServers: onPrem.peakInstances,
    upfrontCapexINR,
    points,
    breakEvenMonths: {
      vsOnDemandIaas: solveBreakEven(onDemand.totalMonthlyCostINR),
      vsReservedIaas: solveBreakEven(reserved.totalMonthlyCostINR),
      vsPaas: solveBreakEven(paas.totalMonthlyCostINR),
      vsSaas: solveBreakEven(saas.totalMonthlyCostINR),
    },
    assumptions: [
      `On-premise incurs ₹${upfrontCapexINR.toLocaleString("en-IN")} upfront CapEx at Month 0 (${onPrem.peakInstances} server${onPrem.peakInstances > 1 ? "s" : ""} × ₹2,40,000), then ₹${Math.round(onPremMonthlyRunningINR).toLocaleString("en-IN")}/month for power, upkeep, storage, and transfer.`,
      "All cloud options begin at ₹0 upfront CapEx and accumulate strictly monthly OpEx.",
      "Assumes steady workload profile without hardware refresh cycles beyond month 36 or sysadmin labor.",
    ],
  };
}
