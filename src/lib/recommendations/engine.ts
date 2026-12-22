import { roundMoney } from "@/lib/format";
import type {
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
  TriggeredRule,
  WorkloadInput,
} from "@/types/cloudwise";

export interface DecisionRuleDefinition {
  id: string;
  category: "service" | "deployment";
  target: ServiceModel | DeploymentModel;
  title: string;
  condition: string;
  reason: string;
  weight: number;
  evaluate: (input: WorkloadInput, profile: TrafficProfile) => boolean;
}

export interface TrafficProfile {
  peakRps: number;
  avgRps: number;
  minRps: number;
  peakToAvgRatio: number;
  burstiness: "Steady" | "Moderate" | "Spiky" | "Extreme";
}

export function analyzeTrafficProfile(hourlyRps: number[]): TrafficProfile {
  const safe = hourlyRps.length === 24 ? hourlyRps : Array(24).fill(0);
  const clean = safe.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const peakRps = Math.max(...clean, 0);
  const minRps = Math.min(...clean, 0);
  const sum = clean.reduce((a, b) => a + b, 0);
  const avgRps = sum / 24;
  const peakToAvgRatio = avgRps > 0 ? roundMoney(peakRps / avgRps) : 1;

  let burstiness: TrafficProfile["burstiness"] = "Steady";
  if (peakToAvgRatio >= 4) burstiness = "Extreme";
  else if (peakToAvgRatio >= 2.2) burstiness = "Spiky";
  else if (peakToAvgRatio >= 1.4) burstiness = "Moderate";

  return {
    peakRps: roundMoney(peakRps),
    avgRps: roundMoney(avgRps),
    minRps: roundMoney(minRps),
    peakToAvgRatio,
    burstiness,
  };
}

/**
 * Complete, transparent, explainable rule catalog.
 * Shared verbatim between the recommendation engine and the "How We Decide" page.
 */
export const RECOMMENDATION_RULES: DecisionRuleDefinition[] = [
  // SERVICE MODEL RULES
  {
    id: "S1",
    category: "service",
    target: "IaaS",
    title: "OS-Level Control Required",
    condition: "requiresOsControl === true",
    reason:
      "You need root access, custom kernels, system packages, or direct networking control—only IaaS exposes the operating system layer.",
    weight: 100,
    evaluate: (input) => input.requiresOsControl,
  },
  {
    id: "S2",
    category: "service",
    target: "IaaS",
    title: "Custom Low-Level / Compute Runtime",
    condition: 'workloadType === "compute-intensive"',
    reason:
      "Heavy custom runtimes, media workers, or legacy binaries benefit from dedicated VM sizing and tuning available on IaaS.",
    weight: 60,
    evaluate: (input) => input.workloadType === "compute-intensive",
  },
  {
    id: "S3",
    category: "service",
    target: "IaaS",
    title: "Sustained High Throughput (> 600 RPS peak)",
    condition: "peakRps > 600 && workloadType !== off-the-shelf",
    reason:
      "Very high request volumes unlock significant Reserved IaaS and Mixed Reserved + On-Demand savings over managed PaaS.",
    weight: 30,
    evaluate: (input, p) => p.peakRps > 600 && input.workloadType !== "off-the-shelf",
  },
  {
    id: "S4",
    category: "service",
    target: "SaaS",
    title: "Ready-to-Use Application Pattern",
    condition: 'workloadType === "off-the-shelf" && !requiresOsControl',
    reason:
      "When standard functionality satisfies the business need, SaaS eliminates build, patching, and scaling overhead immediately.",
    weight: 90,
    evaluate: (input) => input.workloadType === "off-the-shelf" && !input.requiresOsControl,
  },
  {
    id: "S5",
    category: "service",
    target: "SaaS",
    title: "Small Team Seat Economics (≤ 100 users)",
    condition: "users <= 100 && !requiresOsControl && workloadType === off-the-shelf",
    reason:
      "At small headcounts, predictable per-user pricing (₹150/user/mo) keeps monthly expenditure lower than running always-on infrastructure.",
    weight: 35,
    evaluate: (input) =>
      input.users <= 100 && !input.requiresOsControl && input.workloadType === "off-the-shelf",
  },
  {
    id: "S6",
    category: "service",
    target: "PaaS",
    title: "Managed Custom Web / API Deployment",
    condition: 'workloadType ∈ {"web-app", "burst-api"} && !requiresOsControl',
    reason:
      "Startups shipping custom code without OS requirements move faster on PaaS—automated scaling, zero OS patching, and single-unit increments.",
    weight: 85,
    evaluate: (input) =>
      (input.workloadType === "web-app" || input.workloadType === "burst-api") &&
      !input.requiresOsControl,
  },
  {
    id: "S7",
    category: "service",
    target: "PaaS",
    title: "High Elasticity / Burst Traffic Profile",
    condition: "peakToAvgRatio >= 2.2 && !requiresOsControl && workloadType !== off-the-shelf",
    reason:
      "Spiky traffic patterns benefit from PaaS scaling one 150-RPS unit at a time without over-paying for idle full-VM capacity.",
    weight: 35,
    evaluate: (input, p) =>
      p.peakToAvgRatio >= 2.2 && !input.requiresOsControl && input.workloadType !== "off-the-shelf",
  },
  {
    id: "S8",
    category: "service",
    target: "PaaS",
    title: "Shared Multi-Org Platform Without OS Lock",
    condition: 'workloadType === "shared-consortium" && !requiresOsControl',
    reason:
      "Managed PaaS simplifies updates across multiple participating organizations sharing a single codebase.",
    weight: 70,
    evaluate: (input) => input.workloadType === "shared-consortium" && !input.requiresOsControl,
  },

  // DEPLOYMENT MODEL RULES
  {
    id: "D1",
    category: "deployment",
    target: "Private Cloud",
    title: "Strict On-Campus Data Residency (Low Burst)",
    condition: "mustStayOnCampus === true && peakToAvgRatio < 2.2",
    reason:
      "Sensitive campus data must remain within local boundaries. With relatively steady demand, a dedicated Private Cloud avoids external data egress.",
    weight: 95,
    evaluate: (input, p) => input.mustStayOnCampus && p.peakToAvgRatio < 2.2,
  },
  {
    id: "D2",
    category: "deployment",
    target: "Hybrid Cloud",
    title: "On-Campus Data + Elastic Traffic Spikes",
    condition: "mustStayOnCampus === true && peakToAvgRatio >= 2.2",
    reason:
      "Core databases and sensitive records stay on campus (Private), while stateless front-end/API bursts overflow elastically to Public Cloud.",
    weight: 100,
    evaluate: (input, p) => input.mustStayOnCampus && p.peakToAvgRatio >= 2.2,
  },
  {
    id: "D3",
    category: "deployment",
    target: "Community Cloud",
    title: "Shared Consortium Workload",
    condition: 'workloadType === "shared-consortium" && !mustStayOnCampus',
    reason:
      "Multiple colleges, labs, or partner organizations with shared compliance goals reduce cost and risk via a Community Cloud.",
    weight: 90,
    evaluate: (input) => input.workloadType === "shared-consortium" && !input.mustStayOnCampus,
  },
  {
    id: "D4",
    category: "deployment",
    target: "Public Cloud",
    title: "No Residency Restriction & Elastic Scale",
    condition: "!mustStayOnCampus && workloadType !== shared-consortium",
    reason:
      "Without campus residency constraints, Public Cloud offers instant elasticity, zero upfront hardware CapEx, and the lowest operational barrier.",
    weight: 85,
    evaluate: (input) => !input.mustStayOnCampus && input.workloadType !== "shared-consortium",
  },
];

export function generateRecommendation(workload: WorkloadInput): RecommendationResult {
  const trafficProfile = analyzeTrafficProfile(workload.hourlyRps);

  const serviceScores: Record<ServiceModel, number> = { IaaS: 0, PaaS: 0, SaaS: 0 };
  const deploymentScores: Record<DeploymentModel, number> = {
    "Public Cloud": 0,
    "Private Cloud": 0,
    "Hybrid Cloud": 0,
    "Community Cloud": 0,
  };

  const triggeredRules: TriggeredRule[] = [];

  for (const rule of RECOMMENDATION_RULES) {
    if (rule.evaluate(workload, trafficProfile)) {
      triggeredRules.push({
        id: rule.id,
        category: rule.category,
        target: rule.target,
        title: rule.title,
        condition: rule.condition,
        reason: rule.reason,
        weight: rule.weight,
      });

      if (rule.category === "service") {
        serviceScores[rule.target as ServiceModel] += rule.weight;
      } else {
        deploymentScores[rule.target as DeploymentModel] += rule.weight;
      }
    }
  }

  // Fallback defaults if no specialized rule fired
  if (serviceScores.IaaS === 0 && serviceScores.PaaS === 0 && serviceScores.SaaS === 0) {
    serviceScores.PaaS = 40;
  }
  if (
    deploymentScores["Public Cloud"] === 0 &&
    deploymentScores["Private Cloud"] === 0 &&
    deploymentScores["Hybrid Cloud"] === 0 &&
    deploymentScores["Community Cloud"] === 0
  ) {
    deploymentScores["Public Cloud"] = 40;
  }

  // Hard override safety: OS control ALWAYS enforces IaaS
  const serviceModel: ServiceModel = workload.requiresOsControl
    ? "IaaS"
    : (Object.entries(serviceScores).sort((a, b) => b[1] - a[1])[0][0] as ServiceModel);

  const deploymentModel = Object.entries(deploymentScores).sort(
    (a, b) => b[1] - a[1]
  )[0][0] as DeploymentModel;

  const sortedService = Object.values(serviceScores).sort((a, b) => b - a);
  const margin = sortedService[0] - (sortedService[1] ?? 0);
  const confidence: RecommendationResult["confidence"] =
    margin >= 60 ? "High" : margin >= 25 ? "Medium" : "Balanced";

  const serviceDetails = getServiceNarrative(serviceModel, workload, trafficProfile);
  const deploymentDetails = getDeploymentNarrative(deploymentModel, workload, trafficProfile);

  const whyRecommended = triggeredRules
    .filter((r) => r.target === serviceModel || r.target === deploymentModel)
    .sort((a, b) => b.weight - a.weight)
    .map((r) => `${r.title}: ${r.reason}`);

  if (whyRecommended.length === 0) {
    whyRecommended.push(
      `Balanced default for ${workload.users.toLocaleString("en-IN")} users with ${trafficProfile.burstiness.toLowerCase()} traffic (${trafficProfile.peakRps} RPS peak).`
    );
  }

  return {
    serviceModel,
    deploymentModel,
    confidence,
    headline: `${serviceModel} on ${deploymentModel}`,
    summary: `${serviceDetails.summary} ${deploymentDetails.summary}`,
    whyRecommended,
    advantages: [...serviceDetails.advantages, ...deploymentDetails.advantages].slice(0, 5),
    tradeOffs: [...serviceDetails.tradeOffs, ...deploymentDetails.tradeOffs].slice(0, 5),
    alternatives: serviceDetails.alternatives,
    triggeredRules,
    trafficProfile,
  };
}

function getServiceNarrative(
  model: ServiceModel,
  workload: WorkloadInput,
  profile: TrafficProfile
) {
  if (model === "IaaS") {
    return {
      summary:
        "IaaS gives your engineering team full operating-system control, custom runtime flexibility, and access to Reserved / Mixed pricing discounts.",
      advantages: [
        "Full root, kernel, driver, and networking control",
        "Eligible for 40% Reserved IaaS and hybrid reserved + on-demand savings",
        "Predictable VM sizing across Small, Medium, and Large tiers",
      ],
      tradeOffs: [
        "Team manages OS patching, security hardening, and autoscaling rules",
        "Higher operational burden than PaaS for lean startup teams",
      ],
      alternatives: [
        {
          option: "PaaS",
          whenToChoose: "If you can containerize your app and drop the OS-level requirement.",
        },
        {
          option: "On-Premise",
          whenToChoose: `If load stays flat near ${profile.peakRps} RPS beyond the 36-month hardware break-even point.`,
        },
      ],
    };
  }

  if (model === "SaaS") {
    return {
      summary:
        "SaaS delivers instant business capability at predictable per-user pricing with unlimited burst capacity and zero server operations.",
      advantages: [
        "Zero infrastructure setup, patching, or on-call capacity planning",
        "Unlimited request capacity absorbs sudden spikes with zero SLA breaches",
        `Linear seat-based cost for ${workload.users.toLocaleString("en-IN")} users`,
      ],
      tradeOffs: [
        "Limited deep customization and zero OS-level access",
        "Per-seat costs climb quickly if user counts grow into the thousands",
      ],
      alternatives: [
        {
          option: "PaaS",
          whenToChoose:
            "When user counts grow large enough that ₹150/user/mo exceeds running your own managed app.",
        },
        {
          option: "IaaS",
          whenToChoose: "When custom compliance, binaries, or kernel tuning become mandatory.",
        },
      ],
    };
  }

  return {
    summary:
      "PaaS lets you deploy application code directly while the platform scales single 150-RPS instances automatically to match demand.",
    advantages: [
      "Fastest shipping velocity without managing VMs or OS updates",
      "Granular 1-instance scaling minimizes over-provisioning waste",
      "Strong balance of control, cost, and startup agility",
    ],
    tradeOffs: [
      "No OS-level or kernel-level customization",
      "1-hour scale-up delay can still cause brief SLA breaches on sudden vertical spikes",
    ],
    alternatives: [
      {
        option: "IaaS (Reserved / Mixed)",
        whenToChoose: "If steady baseline traffic makes 40%-discounted Reserved VMs cheaper.",
      },
      {
        option: "SaaS",
        whenToChoose: "If a ready-made vendor product can replace your custom build entirely.",
      },
    ],
  };
}

function getDeploymentNarrative(
  model: DeploymentModel,
  _workload: WorkloadInput,
  profile: TrafficProfile
) {
  if (model === "Private Cloud") {
    return {
      summary: "Hosting on a Private Cloud keeps sensitive institutional data strictly on campus.",
      advantages: ["Complete data residency and governance control"],
      tradeOffs: ["Requires local capacity management and upfront infrastructure planning"],
    };
  }
  if (model === "Hybrid Cloud") {
    return {
      summary: `A Hybrid Cloud keeps sensitive records on campus while bursting ${profile.burstiness.toLowerCase()} peaks (${profile.peakRps} RPS) into elastic cloud capacity.`,
      advantages: ["Satisfies campus data residency while preventing peak-hour outages"],
      tradeOffs: ["Cross-environment networking and security synchronization require care"],
    };
  }
  if (model === "Community Cloud") {
    return {
      summary:
        "A Community Cloud shares infrastructure and compliance responsibility across partner institutions.",
      advantages: ["Lower shared infrastructure cost with tailored governance"],
      tradeOffs: ["Requires coordination agreements among participating organizations"],
    };
  }
  return {
    summary:
      "Public Cloud gives immediate elastic scale with zero hardware CapEx and pay-as-you-go economics.",
    advantages: ["Fastest time-to-launch with no upfront server purchase"],
    tradeOffs: ["Outbound egress and long-running peak VMs must be monitored actively"],
  };
}
