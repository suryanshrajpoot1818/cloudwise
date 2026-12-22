"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, Pencil, ArrowLeft } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, MetricCard, PageHeader } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { useCloudWise } from "@/hooks/useCloudWise";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";
import { formatCompactINR, formatINR, safeDateLabel } from "@/lib/format";
import { exportScenarioPdf } from "@/lib/pdf/exportReport";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export function SharedScenarioView({ scenario }: { scenario: SavedScenarioRecord }) {
  const router = useRouter();
  const { setWorkload } = useCloudWise();
  const { pushToast } = useToast();
  const [copied, setCopied] = useState(false);

  const fullEstimate = buildFullEstimate(scenario.workload);
  const best = fullEstimate.cheapestModel;

  const handleCopy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      pushToast({ kind: "success", title: "Shareable URL copied" });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast({ kind: "info", title: "Copy link", description: url });
    }
  };

  const handleLoadEdit = () => {
    setWorkload(scenario.workload);
    router.push("/advisor");
  };

  return (
    <AppShell>
      <div className="mb-4">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#A6A098] hover:text-[#F2EEE6]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Saved Scenarios
        </Link>
      </div>

      <PageHeader
        eyebrow={`Shared Scenario · ID ${scenario.id}`}
        title={scenario.name}
        description={`${scenario.workload.description} Saved ${safeDateLabel(scenario.createdAt)} in Neon PostgreSQL.`}
        actions={
          <>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/16 px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#FFB547]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Share URL"}
            </button>
            <button
              type="button"
              onClick={() => exportScenarioPdf(fullEstimate, scenario.name)}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/16 px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              <Download className="h-3.5 w-3.5" />
              PDF
            </button>
            <button
              type="button"
              onClick={handleLoadEdit}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Load & Edit
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Recommendation"
          value={scenario.recommendation.serviceModel}
          hint={scenario.recommendation.deploymentModel}
          accent
        />
        <MetricCard
          label="Lowest Monthly Cost"
          value={formatINR(best.totalMonthlyCostINR)}
          hint={best.label}
        />
        <MetricCard
          label="Elasticity Savings"
          value={`${scenario.elasticity.summary.savingsPct}%`}
          hint={`${formatINR(scenario.elasticity.summary.monthlySavingsINR)}/mo saved`}
        />
        <MetricCard
          label="SLA Breach Hours"
          value={String(scenario.elasticity.summary.slaBreachCount)}
          hint={`Peak ${scenario.elasticity.summary.peakRps} RPS`}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-panel rounded-sm p-6">
          <h2 className="font-display text-lg font-semibold">Monthly Cost Comparison</h2>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scenario.costComparison.map((m) => ({
                  name: m.shortLabel,
                  Total: Math.round(m.totalMonthlyCostINR),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                <XAxis dataKey="name" stroke="#736E68" tick={{ fontSize: 10 }} />
                <YAxis
                  stroke="#736E68"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  contentStyle={{
                    backgroundColor: "#1A1A1A",
                    border: "1px solid rgba(242,238,230,0.16)",
                    borderRadius: 2,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="Total" fill="#FF5722" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-panel rounded-sm p-6">
          <h2 className="font-display text-lg font-semibold">24-Hour Elasticity Profile</h2>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={scenario.elasticity.hours}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                <XAxis dataKey="hourLabel" stroke="#736E68" tick={{ fontSize: 10 }} />
                <YAxis stroke="#736E68" tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1A1A1A",
                    border: "1px solid rgba(242,238,230,0.16)",
                    borderRadius: 2,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line
                  type="stepAfter"
                  dataKey="fixedInstances"
                  name="Fixed"
                  stroke="#A6A098"
                  strokeDasharray="5 4"
                  dot={false}
                />
                <Line
                  type="stepAfter"
                  dataKey="requiredInstances"
                  name="Required"
                  stroke="#FFB547"
                  dot={false}
                />
                <Line
                  type="stepAfter"
                  dataKey="servingInstances"
                  name="Elastic Serving"
                  stroke="#FF5722"
                  strokeWidth={2}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="cw-panel mt-6 rounded-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Decision Reasoning</h2>
          <Badge tone="amber">{scenario.recommendation.deploymentModel}</Badge>
        </div>
        <ul className="mt-4 space-y-2 text-sm text-[#A6A098]">
          {scenario.recommendation.whyRecommended.map((line, i) => (
            <li key={i} className="border-l-2 border-[#FF5722]/50 pl-3 text-[#F2EEE6]">
              {line}
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
