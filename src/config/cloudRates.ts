/**
 * CENTRALIZED ABES CLOUD RATE CARD (FICTIONAL SIMULATION RATES)
 *
 * Every cost calculation, simulator run, recommendation engine, and UI label
 * must import rates and system parameters from this file. Never scatter these
 * constants across components or API routes.
 */

export type VmSizeKey = "small" | "medium" | "large";

export interface VmSpec {
  key: VmSizeKey;
  label: string;
  vCpu: number;
  ramGB: number;
  hourlyRateINR: number;
  capacityRps: number;
}

export const ABES_CLOUD_RATE_CARD = {
  currency: "INR" as const,
  currencySymbol: "₹",
  providerLabel: "ABES Cloud (Simulated Rate Card)",
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720, // 30 * 24

  iaasVms: {
    small: {
      key: "small",
      label: "VM Small",
      vCpu: 2,
      ramGB: 4,
      hourlyRateINR: 4,
      capacityRps: 100,
    },
    medium: {
      key: "medium",
      label: "VM Medium",
      vCpu: 4,
      ramGB: 8,
      hourlyRateINR: 8,
      capacityRps: 200,
    },
    large: {
      key: "large",
      label: "VM Large",
      vCpu: 8,
      ramGB: 16,
      hourlyRateINR: 16,
      capacityRps: 400,
    },
  } satisfies Record<VmSizeKey, VmSpec>,

  reservedIaas: {
    discountRate: 0.4, // 40% discount off on-demand IaaS hourly rate
    billedHoursPerMonth: 720, // Always charged for all 720 hours
  },

  paas: {
    label: "PaaS App Instance",
    hourlyRateINR: 6,
    capacityRps: 150,
    scaleIncrement: 1, // Scales one instance at a time
  },

  saas: {
    label: "SaaS Seat Subscription",
    monthlyPerUserINR: 150,
    capacityRps: Number.POSITIVE_INFINITY, // Unlimited capacity
  },

  onPremise: {
    label: "On-Premise Server (VM Large Equivalent)",
    equivalentVmKey: "large" as VmSizeKey,
    capacityRps: 400,
    oneTimeHardwareCostINR: 240_000, // ₹2,40,000
    amortizationMonths: 36,
    monthlyAmortizedHardwareINR: 240_000 / 36, // ₹6,666.67/month
    monthlyPowerAndUpkeepINR: 3_000, // ₹3,000/month per server
  },

  storage: {
    monthlyPerGBINR: 2, // ₹2 per GB-month
  },

  dataTransferOut: {
    perGBINR: 5, // ₹5 per GB
  },
} as const;

export const SYSTEM_PARAMETERS = {
  targetUtilization: 0.7, // 70%
  minInstances: 1, // Never below 1 instance at any hour
  scaleUpDelayHours: 1, // An instance added in hour h serves traffic only from hour h+1
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720,
  breakEvenHorizonMonths: 48,
} as const;

export const INSTANCE_OPTIONS = [
  {
    id: "small" as const,
    label: "IaaS VM Small (2 vCPU · 4 GB)",
    shortLabel: "VM Small",
    capacityRps: ABES_CLOUD_RATE_CARD.iaasVms.small.capacityRps,
    hourlyRateINR: ABES_CLOUD_RATE_CARD.iaasVms.small.hourlyRateINR,
    kind: "iaas" as const,
  },
  {
    id: "medium" as const,
    label: "IaaS VM Medium (4 vCPU · 8 GB)",
    shortLabel: "VM Medium",
    capacityRps: ABES_CLOUD_RATE_CARD.iaasVms.medium.capacityRps,
    hourlyRateINR: ABES_CLOUD_RATE_CARD.iaasVms.medium.hourlyRateINR,
    kind: "iaas" as const,
  },
  {
    id: "large" as const,
    label: "IaaS VM Large (8 vCPU · 16 GB)",
    shortLabel: "VM Large",
    capacityRps: ABES_CLOUD_RATE_CARD.iaasVms.large.capacityRps,
    hourlyRateINR: ABES_CLOUD_RATE_CARD.iaasVms.large.hourlyRateINR,
    kind: "iaas" as const,
  },
  {
    id: "paas" as const,
    label: "PaaS App Instance",
    shortLabel: "PaaS Instance",
    capacityRps: ABES_CLOUD_RATE_CARD.paas.capacityRps,
    hourlyRateINR: ABES_CLOUD_RATE_CARD.paas.hourlyRateINR,
    kind: "paas" as const,
  },
] as const;

export type SimulatorInstanceId = (typeof INSTANCE_OPTIONS)[number]["id"];
