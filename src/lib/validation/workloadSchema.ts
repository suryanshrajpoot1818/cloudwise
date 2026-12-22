import { z } from "zod";
import { SYSTEM_PARAMETERS } from "@/config/cloudRates";

export const workloadCategorySchema = z.enum([
  "education",
  "food-delivery",
  "ecommerce",
  "social",
  "saas-tool",
  "other",
]);

export const workloadTypeSchema = z.enum([
  "web-app",
  "off-the-shelf",
  "compute-intensive",
  "shared-consortium",
  "burst-api",
]);

export const hourlyRpsSchema = z
  .array(
    z.coerce
      .number()
      .finite()
      .min(0, "RPS cannot be negative")
      .max(50_000, "RPS must be ≤ 50,000")
  )
  .length(24, "Exactly 24 hourly request rates are required (hours 0–23).");

export const workloadInputSchema = z.object({
  appName: z
    .string()
    .trim()
    .min(2, "Application name must be at least 2 characters.")
    .max(80, "Application name must be 80 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Please add a brief workload description (at least 10 characters).")
    .max(800, "Description must be 800 characters or fewer."),
  users: z.coerce
    .number()
    .finite()
    .int("Number of users must be a whole number.")
    .min(1, "At least 1 user is required.")
    .max(1_000_000, "Users must be ≤ 1,000,000."),
  category: workloadCategorySchema,
  workloadType: workloadTypeSchema,
  hourlyRps: hourlyRpsSchema,
  storageGB: z.coerce
    .number()
    .finite()
    .min(0, "Storage cannot be negative.")
    .max(1_000_000, "Storage must be ≤ 1,000,000 GB."),
  dataTransferGB: z.coerce
    .number()
    .finite()
    .min(0, "Data transfer cannot be negative.")
    .max(1_000_000, "Data transfer must be ≤ 1,000,000 GB."),
  requiresOsControl: z.boolean(),
  mustStayOnCampus: z.boolean(),
});

export const estimateOptionsSchema = z.object({
  instanceId: z.enum(["small", "medium", "large", "paas"]).optional(),
  targetUtilization: z.coerce
    .number()
    .min(0.2, "Target utilization must be between 20% and 100%.")
    .max(1, "Target utilization cannot exceed 100%.")
    .default(SYSTEM_PARAMETERS.targetUtilization),
  minInstances: z.coerce
    .number()
    .int()
    .min(1, "Minimum instances must be at least 1.")
    .max(500)
    .default(SYSTEM_PARAMETERS.minInstances),
  scaleUpDelayHours: z.coerce
    .number()
    .int()
    .min(0, "Scale-up delay cannot be negative.")
    .max(4, "Scale-up delay must be ≤ 4 hours.")
    .default(SYSTEM_PARAMETERS.scaleUpDelayHours),
});

export const estimateRequestSchema = workloadInputSchema.extend({
  simulationOptions: estimateOptionsSchema.optional(),
});

export const saveScenarioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Scenario name must be at least 2 characters.")
    .max(90, "Scenario name must be 90 characters or fewer."),
  workload: workloadInputSchema,
  simulationOptions: estimateOptionsSchema.optional(),
});

export const updateScenarioSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Scenario name must be at least 2 characters.")
    .max(90, "Scenario name must be 90 characters or fewer.")
    .optional(),
  workload: workloadInputSchema.optional(),
  simulationOptions: estimateOptionsSchema.optional(),
});

export const parseWorkloadPromptSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(8, "Describe your workload in at least a short sentence.")
    .max(1200, "Description is too long (max 1200 characters)."),
});

export type WorkloadInputValues = z.infer<typeof workloadInputSchema>;
