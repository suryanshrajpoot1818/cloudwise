import { TRAFFIC_PRESETS } from "@/config/systemConfig";
import type { WorkloadCategory, WorkloadInput, WorkloadType } from "@/types/cloudwise";

/**
 * Deterministic fallback NLP parser for plain-English workload descriptions.
 * Ensures Bonus D always works cleanly even without an external AI API key.
 */
export function parseWorkloadLocally(prompt: string): WorkloadInput {
  const lower = prompt.toLowerCase();

  // Extract user count
  const userMatch = lower.match(/(\d[\d,]*)\s*(students|users|customers|people|employees|members|learners|riders|buyers)/);
  const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\s*(students|users|customers|people|members)?/);
  let users = 500;
  if (userMatch) {
    users = Math.max(1, parseInt(userMatch[1].replace(/,/g, ""), 10));
  } else if (kMatch) {
    users = Math.max(1, Math.round(parseFloat(kMatch[1]) * 1000));
  }

  // Extract storage / transfer if mentioned
  const storageMatch = lower.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(of\s*)?(storage|data|disk|files|db)?/);
  let storageGB = 200;
  if (storageMatch) {
    const val = parseFloat(storageMatch[1]);
    storageGB = Math.round(storageMatch[2] === "tb" ? val * 1000 : val);
  }

  const transferMatch = lower.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(of\s*)?(transfer|egress|bandwidth|traffic)/);
  let dataTransferGB = Math.max(150, Math.round(users * 0.6));
  if (transferMatch) {
    const val = parseFloat(transferMatch[1]);
    dataTransferGB = Math.round(transferMatch[2] === "tb" ? val * 1000 : val);
  }

  // Detect category & traffic preset
  let category: WorkloadCategory = "other";
  let workloadType: WorkloadType = "web-app";
  let presetIndex = 3; // steady-office
  let appName = "Parsed Startup Workload";

  if (/(college|erp|campus|university|attendance|exam|school)/.test(lower)) {
    category = "education";
    presetIndex = 0;
    appName = "Campus ERP System";
  } else if (/(lms|learning|course|classroom|mooc|education)/.test(lower)) {
    category = "education";
    workloadType = /(multiple|consortium|shared|partner|group)/.test(lower)
      ? "shared-consortium"
      : "web-app";
    presetIndex = 3;
    appName = "Learning Management Portal";
  } else if (/(food|delivery|restaurant|meal|lunch|dinner|swiggy|zomato)/.test(lower)) {
    category = "food-delivery";
    workloadType = "burst-api";
    presetIndex = 1;
    appName = "Food Delivery Platform";
  } else if (/(e-?commerce|store|shop|retail|cart|checkout|flash sale)/.test(lower)) {
    category = "ecommerce";
    workloadType = "web-app";
    presetIndex = 2;
    appName = "E-Commerce Storefront";
  } else if (/(social|chat|feed|community|messaging|video)/.test(lower)) {
    category = "social";
    workloadType = "burst-api";
    presetIndex = 4;
    appName = "Social Community App";
  } else if (/(crm|hr|email|internal|ready|off-the-shelf|productivity)/.test(lower)) {
    category = "saas-tool";
    workloadType = "off-the-shelf";
    presetIndex = 3;
    appName = "Internal Business Suite";
  }

  if (/(consortium|multiple colleges|shared infra|partner hospitals|multi-org)/.test(lower)) {
    workloadType = "shared-consortium";
  } else if (/(kernel|custom os|root access|os-level|gpu|legacy binary|driver)/.test(lower)) {
    workloadType = "compute-intensive";
  } else if (/(off-the-shelf|ready-to-use|turnkey|saas)/.test(lower)) {
    workloadType = "off-the-shelf";
  } else if (/(spike|burst|surge|flash|viral)/.test(lower) && workloadType === "web-app") {
    workloadType = "burst-api";
  }

  const requiresOsControl = /(os-level|os control|root access|kernel|custom os|ssh|driver|legacy)/.test(lower);
  const mustStayOnCampus = /(on campus|on-campus|stay on site|on-premise|local server|campus only|must stay|data residency|inside college)/.test(lower);

  // Scale the selected preset proportionally if user count is large/small
  const basePreset = TRAFFIC_PRESETS[presetIndex].hourlyRps;
  const scaleFactor = Math.min(4, Math.max(0.25, users / 1000));
  const hourlyRps = basePreset.map((v) => Math.max(2, Math.round(v * scaleFactor)));

  return {
    appName,
    description: prompt.trim().slice(0, 750),
    users,
    category,
    workloadType,
    hourlyRps,
    storageGB,
    dataTransferGB,
    requiresOsControl,
    mustStayOnCampus,
  };
}
