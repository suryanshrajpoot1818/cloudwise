"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Download,
  Loader2,
  Save,
  Scale,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, MetricCard, PageHeader } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { useCloudWise } from "@/hooks/useCloudWise";
import { formatINR } from "@/lib/format";
import { exportScenarioPdf } from "@/lib/pdf/exportReport";

export default function ResultsPage() {
  const router = useRouter();
  const { workload, estimate } = useCloudWise();
  const { pushToast } = useToast();

  const [scenarioName, setScenarioName] = useState(workload.appName);
  const [saving, setSaving] = useState(false);

  const rec = estimate.recommendation;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName.trim() || workload.appName,
          workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not save scenario.");
      }
      pushToast({
        kind: "success",
        title: "Scenario saved to Neon PostgreSQL",
        description: `Shareable link ready at ${data.sharePath}`,
      });
      router.push(data.sharePath);
    } catch (err) {
      pushToast({
        kind: "error",
        title: "Save failed",
        description: err instanceof Error ? err.message : "Database unavailable.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Recommendation Results"
        title={rec.headline}
        description={rec.summary}
        actions={
          <>
            <button
              type="button"
              onClick={() => exportScenarioPdf(estimate, scenarioName)}
              className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/16 bg-[#181818] px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF Report
            </button>
            <Link
              href="/advisor"
              className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/16 px-4 py-2 text-xs font-medium text-[#A6A098] hover:text-[#F2EEE6]"
            >
              Edit Inputs
            </Link>
          </>
        }
      />

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Service Model"
          value={rec.serviceModel}
          hint={`${rec.confidence} rule confidence`}
          accent
        />
        <MetricCard
          label="Deployment Model"
          value={rec.deploymentModel}
          hint={workload.mustStayOnCampus ? "Campus residency enforced" : "Flexible residency"}
        />
        <MetricCard
          label="Cheapest Monthly"
          value={formatINR(estimate.cheapestModel.totalMonthlyCostINR)}
          hint={estimate.cheapestModel.label}
        />
        <MetricCard
          label="Elasticity Savings"
          value={`${estimate.elasticity.summary.savingsPct}%`}
          hint={`${formatINR(estimate.elasticity.summary.monthlySavingsINR)}/mo vs fixed peak`}
        />
      </div>

      {/* Save to Neon Bar */}
      <div className="cw-panel mt-6 flex flex-col gap-3 rounded-sm p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <label className="font-mono text-[10px] uppercase tracking-wider text-[#FFB547]">
            Save to Neon PostgreSQL & Generate Shareable URL
          </label>
          <input
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder="e.g. Campus ERP — Exam Week Spike"
            className="mt-1.5 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3 py-2 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010] hover:bg-[#FF7043] disabled:opacity-60 sm:mt-4"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save Scenario
        </button>
      </div>

      {/* Explanations */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="cw-panel rounded-sm p-6 lg:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Why CloudWise Recommended This</h2>
            <Link
              href="/how-we-decide"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FFB547] hover:underline"
            >
              <Scale className="h-3 w-3" /> All Rules
            </Link>
          </div>
          <ul className="mt-4 space-y-3">
            {rec.whyRecommended.map((reason, idx) => (
              <li
                key={idx}
                className="flex gap-3 rounded-sm border border-[#F2EEE6]/08 bg-[#141414] p-3.5 text-sm leading-relaxed text-[#F2EEE6]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5722]" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
              Triggered Rules ({rec.triggeredRules.length})
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {rec.triggeredRules.map((rule) => (
                <Badge key={rule.id} tone={rule.category === "service" ? "orange" : "amber"}>
                  {rule.id}: {rule.target} (+{rule.weight})
                </Badge>
              ))}
            </div>
          </div>
        </motion.section>

        <section className="space-y-6 lg:col-span-5">
          <div className="cw-panel rounded-sm p-6">
            <h3 className="font-display text-lg font-semibold text-[#F2EEE6]">Key Advantages</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#A6A098]">
              {rec.advantages.map((adv, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFB547]" />
                  {adv}
                </li>
              ))}
            </ul>
          </div>

          <div className="cw-panel rounded-sm p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#FF5722]" />
              <h3 className="font-display text-lg font-semibold text-[#F2EEE6]">Trade-Offs</h3>
            </div>
            <ul className="mt-3 space-y-2 text-sm text-[#A6A098]">
              {rec.tradeOffs.map((t, idx) => (
                <li key={idx} className="flex gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF5722]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="cw-panel rounded-sm p-6">
            <h3 className="font-display text-lg font-semibold text-[#F2EEE6]">
              Alternative Considerations
            </h3>
            <div className="mt-3 space-y-3">
              {rec.alternatives.map((alt) => (
                <div key={alt.option} className="border-l-2 border-[#F2EEE6]/16 pl-3">
                  <p className="text-xs font-semibold text-[#F2EEE6]">{alt.option}</p>
                  <p className="mt-0.5 text-xs text-[#A6A098]">{alt.whenToChoose}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Next Actions */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/costs"
          className="cw-panel group flex items-center justify-between rounded-sm p-5 transition-colors hover:border-[#FF5722]/45"
        >
          <div className="flex items-center gap-3.5">
            <BarChart3 className="h-5 w-5 text-[#FFB547]" />
            <div>
              <p className="font-display text-base font-semibold text-[#F2EEE6]">
                Inspect 5-Model Cost Comparison & Break-Even
              </p>
              <p className="text-xs text-[#A6A098]">
                Includes Mixed Reserved + On-Demand IaaS optimizer.
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#A6A098] transition-transform group-hover:translate-x-1 group-hover:text-[#FF5722]" />
        </Link>

        <Link
          href="/simulator"
          className="cw-panel group flex items-center justify-between rounded-sm p-5 transition-colors hover:border-[#FF5722]/45"
        >
          <div className="flex items-center gap-3.5">
            <Activity className="h-5 w-5 text-[#FF5722]" />
            <div>
              <p className="font-display text-base font-semibold text-[#F2EEE6]">
                Play Back 24-Hour Elasticity Simulation
              </p>
              <p className="text-xs text-[#A6A098]">
                {estimate.elasticity.summary.slaBreachCount} SLA breach hour(s) detected with 1h delay.
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[#A6A098] transition-transform group-hover:translate-x-1 group-hover:text-[#FF5722]" />
        </Link>
      </div>
    </AppShell>
  );
}
