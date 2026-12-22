import test from "node:test";
import assert from "node:assert/strict";
import { ABES_CLOUD_RATE_CARD } from "../src/config/cloudRates";
import {
  calculateRequiredInstances,
  runElasticitySimulation,
} from "../src/lib/elasticity/simulator";
import {
  calculateBreakEvenAnalysis,
  calculateCostComparison,
  calculateMixedIaasOptimization,
} from "../src/lib/calculations/costEngine";
import { generateRecommendation } from "../src/lib/recommendations/engine";
import { parseWorkloadLocally } from "../src/lib/recommendations/promptParser";
import { workloadInputSchema } from "../src/lib/validation/workloadSchema";
import type { WorkloadInput } from "../src/types/cloudwise";

const baseWorkload: WorkloadInput = {
  appName: "Test ERP",
  description: "College ERP workload used for automated verification of CloudWise math.",
  users: 800,
  category: "education",
  workloadType: "web-app",
  hourlyRps: Array(24).fill(100),
  storageGB: 100,
  dataTransferGB: 50,
  requiresOsControl: false,
  mustStayOnCampus: false,
};

test("calculateRequiredInstances enforces minimum of 1 even for zero/negative RPS", () => {
  assert.equal(calculateRequiredInstances(0, 100, 0.7, 1), 1);
  assert.equal(calculateRequiredInstances(-20, 200, 0.7, 1), 1);
  assert.equal(calculateRequiredInstances(70, 100, 0.7, 1), 1);
  assert.equal(calculateRequiredInstances(71, 100, 0.7, 1), 2);
  assert.equal(calculateRequiredInstances(140, 200, 0.7, 1), 1);
  assert.equal(calculateRequiredInstances(141, 200, 0.7, 1), 2);
  assert.equal(calculateRequiredInstances(281, 400, 0.7, 1), 2);
});

test("Elasticity simulator models 1-hour scale-up delay and detects SLA breaches honestly", () => {
  const traffic = Array(24).fill(20);
  traffic[10] = 500; // Sudden spike at 10:00
  traffic[11] = 500; // Sustained high at 11:00
  traffic[12] = 500; // Sustained high at 12:00

  const sim = runElasticitySimulation(traffic, {
    instanceId: "small", // 100 RPS -> 70 eff RPS
    targetUtilization: 0.7,
    minInstances: 1,
    scaleUpDelayHours: 1,
  });

  // ceil(500 / 70) = 8 required instances
  assert.equal(sim.hours[10].requiredInstances, 8);
  // Hour 10 only has 1 serving instance -> SLA BREACH!
  assert.equal(sim.hours[10].servingInstances, 1);
  assert.equal(sim.hours[10].bootingInstances, 7);
  assert.equal(sim.hours[10].isSlaBreach, true);
  // Hour 11 gets the 7 booting instances -> 8 serving -> no breach
  assert.equal(sim.hours[11].servingInstances, 8);
  assert.equal(sim.hours[11].isSlaBreach, false);
  // Hour 12 stays at 8 serving -> no breach
  assert.equal(sim.hours[12].servingInstances, 8);
  assert.equal(sim.hours[12].isSlaBreach, false);
  // Hour 13 scales back down to 1
  assert.equal(sim.hours[13].servingInstances, 1);

  assert.deepEqual(sim.summary.slaBreachHours, [10]);
  assert.ok(sim.summary.monthlySavingsINR > 0);
});

test("Zero-delay simulation eliminates spike SLA breaches", () => {
  const traffic = Array(24).fill(20);
  traffic[8] = 600;
  const sim = runElasticitySimulation(traffic, {
    instanceId: "medium",
    scaleUpDelayHours: 0,
  });
  assert.equal(sim.summary.slaBreachCount, 0);
});

test("All five monthly cost models match exact ABES Cloud rate card math", () => {
  // Flat 100 RPS -> Storage: 100*2 = 200, Transfer: 50*5 = 250
  const result = calculateCostComparison(baseWorkload);
  const byId = Object.fromEntries(result.estimates.map((e) => [e.id, e]));

  // Verify storage and transfer charges
  for (const model of result.estimates) {
    assert.equal(model.storageCostINR, 200);
    assert.equal(model.transferCostINR, 250);
    assert.equal(
      Math.round(model.totalMonthlyCostINR * 100),
      Math.round((model.computeCostINR + 450) * 100)
    );
  }

  // Flat 100 RPS:
  // - VM Small (eff 70): 2 instances * ₹4 * 720 = ₹5,760
  // - VM Medium (eff 140): 1 instance * ₹8 * 720 = ₹5,760
  // - VM Large (eff 280): 1 instance * ₹16 * 720 = ₹11,520
  assert.equal(byId["on-demand-iaas"].computeCostINR, 5760);

  // Reserved IaaS: 40% discount across all 720 hours -> 5760 * 0.6 = 3456
  assert.equal(byId["reserved-iaas"].computeCostINR, 3456);

  // PaaS (150 RPS, eff 105): 1 instance * ₹6 * 720 = ₹4,320
  assert.equal(byId["paas"].computeCostINR, 4320);

  // SaaS: 800 users * ₹150 = ₹1,20,000
  assert.equal(byId["saas"].computeCostINR, 800 * ABES_CLOUD_RATE_CARD.saas.monthlyPerUserINR);

  // On-Premise: 1 server -> 240000/36 + 3000 = 9666.67
  assert.equal(byId["on-premise"].computeCostINR, 9666.67);
  assert.equal(byId["reserved-iaas"].isCheapest, true);
});

test("Recommendation engine applies explainable service & deployment rules", () => {
  // Rule S1 + D2: OS control + on-campus + spiky -> IaaS + Hybrid Cloud
  const spiky = Array(24).fill(20);
  spiky[9] = 400;
  const r1 = generateRecommendation({
    ...baseWorkload,
    hourlyRps: spiky,
    requiresOsControl: true,
    mustStayOnCampus: true,
  });
  assert.equal(r1.serviceModel, "IaaS");
  assert.equal(r1.deploymentModel, "Hybrid Cloud");

  // On-campus + flat -> Private Cloud
  const r2 = generateRecommendation({
    ...baseWorkload,
    requiresOsControl: false,
    mustStayOnCampus: true,
  });
  assert.equal(r2.deploymentModel, "Private Cloud");

  // Off-the-shelf small team -> SaaS + Public Cloud
  const r3 = generateRecommendation({
    ...baseWorkload,
    users: 40,
    workloadType: "off-the-shelf",
    requiresOsControl: false,
    mustStayOnCampus: false,
  });
  assert.equal(r3.serviceModel, "SaaS");
  assert.equal(r3.deploymentModel, "Public Cloud");

  // Shared consortium -> Community Cloud
  const r4 = generateRecommendation({
    ...baseWorkload,
    workloadType: "shared-consortium",
    mustStayOnCampus: false,
  });
  assert.equal(r4.deploymentModel, "Community Cloud");
});

test("Mixed Reserved + On-Demand never costs more than pure On-Demand or pure Reserved", () => {
  const spiky = Array(24).fill(40);
  spiky[12] = 520;
  spiky[13] = 520;
  spiky[19] = 600;
  const workload = { ...baseWorkload, hourlyRps: spiky };
  const mixed = calculateMixedIaasOptimization(workload);
  assert.ok(mixed.totalMonthlyCostINR <= mixed.pureOnDemandTotalINR);
  assert.ok(mixed.totalMonthlyCostINR <= mixed.pureReservedTotalINR);
});

test("Break-even analysis produces 49 monthly points (Month 0..48)", () => {
  const cost = calculateCostComparison(baseWorkload);
  const be = calculateBreakEvenAnalysis(cost.estimates, 48);
  assert.equal(be.points.length, 49);
  assert.equal(be.points[0].onPremiseCumulativeINR, 240_000);
  assert.equal(be.points[0].onDemandIaasCumulativeINR, 0);
});

test("Plain-English parser extracts users and campus constraint", () => {
  const parsed = parseWorkloadLocally(
    "I am building a college ERP for 800 students. Traffic spikes during attendance and exams. Data must stay on campus."
  );
  assert.equal(parsed.users, 800);
  assert.equal(parsed.mustStayOnCampus, true);
  assert.equal(parsed.hourlyRps.length, 24);
  const check = workloadInputSchema.safeParse(parsed);
  assert.equal(check.success, true);
});
