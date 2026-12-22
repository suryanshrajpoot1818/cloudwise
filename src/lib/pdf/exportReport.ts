import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { ABES_CLOUD_RATE_CARD } from "@/config/cloudRates";
import { formatINR } from "@/lib/format";
import type { EstimateResponse } from "@/types/cloudwise";

/**
 * Generates a crisp, executive-grade CloudWise PDF scenario report client-side.
 * Works reliably on serverless deployments without Chromium or external services.
 */
export function exportScenarioPdf(estimate: EstimateResponse, scenarioTitle?: string) {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const title = scenarioTitle || estimate.workload.appName;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(16, 16, 16);
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFillColor(255, 87, 34);
  doc.rect(0, 84, pageWidth, 4, "F");

  doc.setTextColor(255, 181, 71);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("CLOUDWISE  //  CLOUD INFRASTRUCTURE INTELLIGENCE REPORT", 40, 32);

  doc.setTextColor(242, 238, 230);
  doc.setFontSize(20);
  doc.text(title, 40, 58);

  doc.setTextColor(166, 160, 152);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `Generated: ${new Date().toLocaleString("en-IN")}  ·  Rate Card: ${ABES_CLOUD_RATE_CARD.providerLabel}`,
    40,
    74
  );

  let y = 116;

  // 1. Workload Summary & Recommendation
  doc.setTextColor(16, 16, 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Workload Summary & Recommended Strategy", 40, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    theme: "grid",
    headStyles: { fillColor: [25, 25, 25], textColor: [242, 238, 230], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [35, 35, 35] },
    head: [["Metric", "Value", "Metric", "Value"]],
    body: [
      [
        "Service Model",
        estimate.recommendation.serviceModel,
        "Deployment Model",
        estimate.recommendation.deploymentModel,
      ],
      [
        "Users",
        estimate.workload.users.toLocaleString("en-IN"),
        "Peak / Avg RPS",
        `${estimate.recommendation.trafficProfile.peakRps} / ${estimate.recommendation.trafficProfile.avgRps}`,
      ],
      [
        "Storage",
        `${estimate.workload.storageGB} GB`,
        "Data Transfer Out",
        `${estimate.workload.dataTransferGB} GB`,
      ],
      [
        "OS-Level Control",
        estimate.workload.requiresOsControl ? "Required (Yes)" : "No",
        "Campus Residency",
        estimate.workload.mustStayOnCampus ? "Must Stay on Campus" : "Flexible",
      ],
    ],
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // Recommendation explanation
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Why Recommended:", 40, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (const line of estimate.recommendation.whyRecommended.slice(0, 4)) {
    const wrapped = doc.splitTextToSize(`• ${line}`, pageWidth - 80);
    doc.text(wrapped, 44, y);
    y += wrapped.length * 11 + 2;
  }

  y += 10;

  // 2. Five-Model Monthly Cost Comparison
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Monthly Cost Comparison (30 Days / 720 Hours)", 40, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    theme: "striped",
    headStyles: { fillColor: [255, 87, 34], textColor: [16, 16, 16], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    head: [["Model", "Configuration", "Compute", "Storage", "Transfer", "Total / Mo"]],
    body: estimate.costComparison.map((m) => [
      `${m.label}${m.isCheapest ? " (Best)" : ""}`,
      m.instanceDetail,
      formatINR(m.computeCostINR),
      formatINR(m.storageCostINR),
      formatINR(m.transferCostINR),
      formatINR(m.totalMonthlyCostINR),
    ]),
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // 3. Elasticity & SLA Breach Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Elasticity Simulation & SLA Summary", 40, y);
  y += 10;

  const s = estimate.elasticity.summary;
  autoTable(doc, {
    startY: y,
    theme: "grid",
    headStyles: { fillColor: [25, 25, 25], textColor: [242, 238, 230], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    head: [["Elasticity Metric", "Result"]],
    body: [
      ["Simulated Instance", `${estimate.elasticity.instanceLabel} (${estimate.elasticity.capacityRps} RPS · ₹${estimate.elasticity.hourlyRateINR}/hr)`],
      ["Fixed Peak Provisioning Cost / Mo", formatINR(s.monthlyFixedComputeINR)],
      ["Elastic Provisioning Cost / Mo", formatINR(s.monthlyElasticComputeINR)],
      ["Estimated Monthly Elasticity Savings", `${formatINR(s.monthlySavingsINR)} (${s.savingsPct}%)`],
      ["Fixed Over-Provisioning Waste", `${s.fixedWastePct}%`],
      [
        "SLA Breach Hours (1h scale-up delay)",
        s.slaBreachCount > 0
          ? `${s.slaBreachCount} hours (${s.slaBreachHours.map((h) => `${h}:00`).join(", ")})`
          : "0 hours (Clean)",
      ],
      [
        "Bonus B — Optimal Mixed IaaS",
        `${estimate.mixedIaas.reservedInstances} Reserved + up to ${estimate.mixedIaas.maxOnDemandInstances} On-Demand ${estimate.mixedIaas.vmLabel} (${formatINR(estimate.mixedIaas.totalMonthlyCostINR)}/mo)`,
      ],
    ],
    margin: { left: 40, right: 40 },
  });

  // Page 2: 24-Hour Table
  doc.addPage();
  doc.setFillColor(16, 16, 16);
  doc.rect(0, 0, pageWidth, 44, "F");
  doc.setTextColor(242, 238, 230);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("4. Hour-by-Hour Elasticity Ledger (00:00 – 23:00)", 40, 27);

  autoTable(doc, {
    startY: 60,
    theme: "striped",
    headStyles: { fillColor: [25, 25, 25], textColor: [242, 238, 230], fontSize: 8 },
    bodyStyles: { fontSize: 7.8 },
    head: [["Hour", "RPS", "Required", "Serving", "Booting", "Fixed", "Elastic Cost", "Event"]],
    body: estimate.elasticity.hours.map((pt) => [
      pt.hourLabel,
      String(pt.rps),
      String(pt.requiredInstances),
      String(pt.servingInstances),
      String(pt.bootingInstances),
      String(pt.fixedInstances),
      formatINR(pt.elasticCostINR),
      pt.isSlaBreach ? "SLA BREACH" : pt.event,
    ]),
    didParseCell(hookData) {
      if (hookData.section === "body" && hookData.column.index === 7) {
        if (hookData.cell.raw === "SLA BREACH") {
          hookData.cell.styles.textColor = [220, 38, 38];
          hookData.cell.styles.fontStyle = "bold";
        }
      }
    },
    margin: { left: 40, right: 40 },
  });

  const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  doc.save(`cloudwise-report-${safeSlug || "scenario"}.pdf`);
}
