import {
  ABES_CLOUD_RATE_CARD,
  INSTANCE_OPTIONS,
  SYSTEM_PARAMETERS,
  type SimulatorInstanceId,
} from "@/config/cloudRates";
import { formatHour, roundMoney } from "@/lib/format";
import type { ElasticityHourPoint, ElasticitySimulationResult } from "@/types/cloudwise";

export interface ElasticityOptions {
  instanceId?: SimulatorInstanceId;
  targetUtilization?: number;
  minInstances?: number;
  scaleUpDelayHours?: number;
}

/**
 * Mandatory CloudWise instance requirement formula:
 *
 *   required = max(minInstances, ceil(rps / (capacity * targetUtilization)))
 *
 * Returns at least `minInstances` (default 1) for every hour, even when RPS is 0.
 */
export function calculateRequiredInstances(
  rps: number,
  capacityRps: number,
  targetUtilization: number = SYSTEM_PARAMETERS.targetUtilization,
  minInstances: number = SYSTEM_PARAMETERS.minInstances
): number {
  const safeMin = Math.max(1, Math.floor(minInstances));
  if (!Number.isFinite(rps) || rps <= 0) return safeMin;
  if (!Number.isFinite(capacityRps) || capacityRps <= 0) return safeMin;
  const safeUtil = Math.min(1, Math.max(0.05, targetUtilization));
  const effectiveCapacity = capacityRps * safeUtil;
  return Math.max(safeMin, Math.ceil(rps / effectiveCapacity));
}

export function getInstanceMeta(instanceId: SimulatorInstanceId = "medium") {
  const found = INSTANCE_OPTIONS.find((item) => item.id === instanceId);
  return found ?? INSTANCE_OPTIONS[1];
}

/**
 * Runs a transparent 24-hour elasticity simulation comparing:
 *  - Fixed provisioning: sized once for peak hour across all 24 hours.
 *  - Elastic provisioning: tracks hourly demand while respecting the
 *    configured scale-up delay (default 1 hour).
 *
 * Steady-state initialization:
 *  Hour 0 begins with the serving capacity needed at hour 23 so a continuous
 *  flat workload does not suffer an artificial cold-start breach, while any
 *  sudden jump at hour 0 (e.g., quiet night -> sudden spike) is accurately
 *  flagged as an SLA breach.
 *
 * Scale-up policy:
 *  If required[h] > (serving + already queued to boot), we immediately request
 *  the shortfall. Those instances remain in "booting" state for `scaleUpDelayHours`
 *  and only become active serving capacity at hour h + scaleUpDelayHours.
 *
 * Scale-down policy:
 *  When required[h] < serving, excess active instances are scaled down at the
 *  start of the hour down to max(minInstances, required[h]). Booting instances
 *  no longer needed for the lower target are cancelled cleanly.
 *
 * Billing policy:
 *  Every active serving instance is billed at the instance hourly rate.
 */
export function runElasticitySimulation(
  hourlyRpsInput: number[],
  options: ElasticityOptions = {}
): ElasticitySimulationResult {
  const hourlyRps = Array.from({ length: 24 }, (_, idx) => {
    const val = hourlyRpsInput[idx] ?? 0;
    return Number.isFinite(val) && val > 0 ? val : 0;
  });

  const meta = getInstanceMeta(options.instanceId ?? "medium");
  const targetUtilization = Math.min(
    1,
    Math.max(0.2, options.targetUtilization ?? SYSTEM_PARAMETERS.targetUtilization)
  );
  const minInstances = Math.max(
    SYSTEM_PARAMETERS.minInstances,
    Math.floor(options.minInstances ?? SYSTEM_PARAMETERS.minInstances)
  );
  const scaleUpDelayHours = Math.min(
    4,
    Math.max(0, Math.floor(options.scaleUpDelayHours ?? SYSTEM_PARAMETERS.scaleUpDelayHours))
  );

  const effectivePerInstance = meta.capacityRps * targetUtilization;
  const requiredByHour = hourlyRps.map((rps) =>
    calculateRequiredInstances(rps, meta.capacityRps, targetUtilization, minInstances)
  );

  const peakRps = Math.max(...hourlyRps, 0);
  const maxRequiredInstances = Math.max(...requiredByHour, minInstances);
  const fixedInstances = maxRequiredInstances;

  // Steady-state handoff from hour 23 -> hour 0
  let serving = Math.max(minInstances, requiredByHour[23]);
  // Map of activationHour -> instances scheduled to finish booting
  const pendingArrivals = new Map<number, number>();

  const hours: ElasticityHourPoint[] = [];
  const slaBreachHours: number[] = [];

  for (let h = 0; h < 24; h++) {
    const rps = hourlyRps[h];
    const required = requiredByHour[h];

    // 1. Activate instances whose boot delay finished at hour h
    const arrivedNow = pendingArrivals.get(h) ?? 0;
    if (arrivedNow > 0) {
      serving += arrivedNow;
      pendingArrivals.delete(h);
    }

    // 2. Scale down immediately if current serving exceeds demand
    let scaledDownNow = false;
    if (serving > required) {
      serving = Math.max(minInstances, required);
      scaledDownNow = true;
      // Cancel unneeded in-flight launches
      pendingArrivals.clear();
    }

    // 3. Calculate currently booting instances (still waiting for delay)
    let bootingTotal = 0;
    pendingArrivals.forEach((count) => {
      bootingTotal += count;
    });

    // 4. If delay is 0, scale-up is instantaneous
    let queuedNow = 0;
    if (scaleUpDelayHours === 0 && serving < required) {
      queuedNow = required - serving;
      serving = required;
    } else if (serving + bootingTotal < required) {
      // Queue only the gap not already covered by booting instances
      queuedNow = required - (serving + bootingTotal);
      const arrivalHour = h + scaleUpDelayHours;
      pendingArrivals.set(arrivalHour, (pendingArrivals.get(arrivalHour) ?? 0) + queuedNow);
      bootingTotal += queuedNow;
    }

    // 5. Evaluate SLA breach & over-provisioning
    const shortfallInstances = Math.max(0, required - serving);
    const isSlaBreach = shortfallInstances > 0;
    if (isSlaBreach) {
      slaBreachHours.push(h);
    }

    const overProvisionedElastic = Math.max(0, serving - required);
    const overProvisionedFixed = Math.max(0, fixedInstances - required);
    const servingCapacityRps = serving * meta.capacityRps;
    const effectiveCapacityRps = serving * effectivePerInstance;
    const utilizationPct =
      servingCapacityRps > 0 ? Math.min(200, roundMoney((rps / servingCapacityRps) * 100)) : 0;

    let event: ElasticityHourPoint["event"] = "Steady";
    if (isSlaBreach) {
      event = "SLA Breach";
    } else if (queuedNow > 0) {
      event = "Scale Up Queued";
    } else if (arrivedNow > 0) {
      event = "Scale Up Active";
    } else if (scaledDownNow) {
      event = "Scale Down";
    }

    hours.push({
      hour: h,
      hourLabel: formatHour(h),
      rps: roundMoney(rps),
      requiredInstances: required,
      servingInstances: serving,
      bootingInstances: bootingTotal,
      fixedInstances,
      effectiveCapacityRps: roundMoney(effectiveCapacityRps),
      servingCapacityRps: roundMoney(servingCapacityRps),
      overProvisionedElastic,
      overProvisionedFixed,
      shortfallInstances,
      isSlaBreach,
      elasticCostINR: roundMoney(serving * meta.hourlyRateINR),
      fixedCostINR: roundMoney(fixedInstances * meta.hourlyRateINR),
      utilizationPct,
      event,
    });
  }

  const dailyElasticInstanceHours = hours.reduce((acc, row) => acc + row.servingInstances, 0);
  const dailyFixedInstanceHours = hours.reduce((acc, row) => acc + row.fixedInstances, 0);
  const dailyElasticComputeINR = roundMoney(dailyElasticInstanceHours * meta.hourlyRateINR);
  const dailyFixedComputeINR = roundMoney(dailyFixedInstanceHours * meta.hourlyRateINR);
  const monthlyElasticComputeINR = roundMoney(
    dailyElasticComputeINR * ABES_CLOUD_RATE_CARD.daysPerMonth
  );
  const monthlyFixedComputeINR = roundMoney(
    dailyFixedComputeINR * ABES_CLOUD_RATE_CARD.daysPerMonth
  );
  const monthlySavingsINR = roundMoney(monthlyFixedComputeINR - monthlyElasticComputeINR);
  const savingsPct =
    dailyFixedComputeINR > 0
      ? roundMoney(((dailyFixedComputeINR - dailyElasticComputeINR) / dailyFixedComputeINR) * 100)
      : 0;

  const overProvisionedFixedHours = hours.reduce((acc, row) => acc + row.overProvisionedFixed, 0);
  const overProvisionedElasticHours = hours.reduce(
    (acc, row) => acc + row.overProvisionedElastic,
    0
  );
  const fixedWastePct =
    dailyFixedInstanceHours > 0
      ? roundMoney((overProvisionedFixedHours / dailyFixedInstanceHours) * 100)
      : 0;
  const elasticWastePct =
    dailyElasticInstanceHours > 0
      ? roundMoney((overProvisionedElasticHours / dailyElasticInstanceHours) * 100)
      : 0;

  return {
    instanceId: meta.id,
    instanceLabel: meta.label,
    capacityRps: meta.capacityRps,
    hourlyRateINR: meta.hourlyRateINR,
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
    hours,
    summary: {
      peakRps: roundMoney(peakRps),
      fixedInstances,
      maxRequiredInstances,
      slaBreachHours,
      slaBreachCount: slaBreachHours.length,
      dailyElasticInstanceHours,
      dailyFixedInstanceHours,
      dailyElasticComputeINR,
      dailyFixedComputeINR,
      monthlyElasticComputeINR,
      monthlyFixedComputeINR,
      monthlySavingsINR,
      savingsPct,
      fixedWastePct,
      elasticWastePct,
      overProvisionedFixedHours,
      overProvisionedElasticHours,
    },
    policyNotes: [
      `Required instances per hour = max(${minInstances}, ceil(RPS / (${meta.capacityRps} × ${(
        targetUtilization * 100
      ).toFixed(0)}%))).`,
      `Scale-up delay is ${scaleUpDelayHours} hour${scaleUpDelayHours === 1 ? "" : "s"}: newly requested capacity enters booting state immediately and serves traffic starting from the next hour${scaleUpDelayHours > 1 ? "s" : ""}.`,
      "Scale-down policy is immediate when hourly demand drops below active serving capacity, respecting the minimum instance floor.",
      "Hour 0 starts from steady-state hour-23 demand so continuous flat workloads avoid artificial cold-start breaches.",
      "Billing applies to active serving instances per hour under the fictional ABES Cloud rate card.",
    ],
  };
}
