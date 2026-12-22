"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Download, Layers, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, MetricCard, PageHeader } from "@/components/ui/Primitives";
import { ABES_CLOUD_RATE_CARD } from "@/config/cloudRates";
import { useCloudWise } from "@/hooks/useCloudWise";
import { formatCompactINR, formatHour, formatINR, cn } from "@/lib/format";
import { exportScenarioPdf } from "@/lib/pdf/exportReport";

export default function CostsPage() {
  const { workload, estimate } = useCloudWise();
  const [selectedModelId, setSelectedModelId] = useState(estimate.cheapestModel.id);

  const stackedData = estimate.costComparison.map((m) => ({
    name: m.shortLabel,
    Compute: Math.round(m.computeCostINR),
    Storage: Math.round(m.storageCostINR),
    Transfer: Math.round(m.transferCostINR),
    Total: Math.round(m.totalMonthlyCostINR),
  }));

  const breakEvenData = estimate.breakEven.points.filter((p) => p.month % 3 === 0);
  const mixedData = estimate.mixedIaas.hourlyMix.map((h) => ({
    hour: formatHour(h.hour),
    Reserved: h.reservedUsed,
    OnDemand: h.onDemandUsed,
  }));

  const maxSavingsPct = estimate.cheapestModel.savingsVsMostExpensivePct;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Cost Intelligence"
        title="Monthly Cloud Economics (30 Days · 720 Hours)"
        description={`Dynamic five-model cost comparison for ${workload.appName} using the exact fictional ABES Cloud rate card. All values are computed live from your workload inputs.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => exportScenarioPdf(estimate)}
              className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/16 bg-[#181818] px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <Link
              href="/advisor"
              className="rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              Modify Workload
            </Link>
          </>
        }
      />

      {/* Top KPI summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Best Value Model"
          value={estimate.cheapestModel.shortLabel}
          hint={`${formatINR(estimate.cheapestModel.totalMonthlyCostINR)}/month total`}
          accent
        />
        <MetricCard
          label="Max Savings vs Highest"
          value={`${maxSavingsPct}%`}
          hint={`Saves ${formatINR(
            estimate.mostExpensiveModel.totalMonthlyCostINR -
              estimate.cheapestModel.totalMonthlyCostINR
          )}/mo vs ${estimate.mostExpensiveModel.shortLabel}`}
        />
        <MetricCard
          label="Storage + Transfer"
          value={formatINR(
            workload.storageGB * ABES_CLOUD_RATE_CARD.storage.monthlyPerGBINR +
              workload.dataTransferGB * ABES_CLOUD_RATE_CARD.dataTransferOut.perGBINR
          )}
          hint={`${workload.storageGB} GB @ ₹2 · ${workload.dataTransferGB} GB @ ₹5`}
        />
        <MetricCard
          label="Bonus B · Mixed IaaS"
          value={formatINR(estimate.mixedIaas.totalMonthlyCostINR)}
          hint={`${estimate.mixedIaas.reservedInstances} Reserved + peak OD (${estimate.mixedIaas.vmLabel})`}
        />
      </div>

      {/* 5 Side-by-side comparison cards */}
      <div className="mt-8 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
        {estimate.costComparison.map((model) => {
          const isSelected = selectedModelId === model.id;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => setSelectedModelId(model.id)}
              className={cn(
                "relative flex h-full flex-col justify-between rounded-sm border p-4 text-left transition-all",
                model.isCheapest
                  ? "border-[#FF5722]/60 bg-gradient-to-b from-[#251712] to-[#151515]"
                  : isSelected
                  ? "border-[#FFB547]/50 bg-[#1C1B18]"
                  : "border-[#F2EEE6]/10 bg-[#151515] hover:border-[#F2EEE6]/24"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
                    {model.serviceModel}
                  </span>
                  {model.isCheapest && <Badge tone="orange">Cheapest</Badge>}
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-[#F2EEE6]">
                  {model.label}
                </h3>
                <p className="mt-2 font-mono text-2xl font-semibold text-[#F2EEE6] tabular-nums">
                  {formatCompactINR(model.totalMonthlyCostINR)}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-[#736E68]">
                  {formatINR(model.totalMonthlyCostINR)} / month
                </p>
                <p className="mt-3 text-[11px] leading-relaxed text-[#A6A098]">
                  {model.instanceDetail}
                </p>
              </div>
              <div className="mt-4 space-y-1 border-t border-[#F2EEE6]/08 pt-3 font-mono text-[10px]">
                <div className="flex justify-between">
                  <span className="text-[#736E68]">Compute</span>
                  <span className="text-[#F2EEE6] tabular-nums">
                    {formatINR(model.computeCostINR)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#736E68]">Storage</span>
                  <span className="text-[#F2EEE6] tabular-nums">
                    {formatINR(model.storageCostINR)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#736E68]">Transfer</span>
                  <span className="text-[#F2EEE6] tabular-nums">
                    {formatINR(model.transferCostINR)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected model assumptions */}
      {estimate.costComparison
        .filter((m) => m.id === selectedModelId)
        .map((m) => (
          <div key={m.id} className="cw-panel mt-4 rounded-sm p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFB547]">
              Modelling Assumptions — {m.label}
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-2 text-xs text-[#A6A098] md:grid-cols-3">
              {m.assumptions.map((a, i) => (
                <li key={i} className="border-l border-[#F2EEE6]/16 pl-3">
                  {a}
                </li>
              ))}
            </ul>
          </div>
        ))}

      {/* Charts */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="cw-panel rounded-sm p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-semibold">
            Cost Breakdown: Compute vs. Storage vs. Transfer
          </h2>
          <p className="mt-1 text-xs text-[#A6A098]">
            Stacked monthly INR expenditure across all five deployment strategies.
          </p>
          <div className="mt-5 h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stackedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                <XAxis dataKey="name" stroke="#736E68" tick={{ fontSize: 11 }} />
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
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Compute" stackId="a" fill="#FF5722" />
                <Bar dataKey="Storage" stackId="a" fill="#FFB547" />
                <Bar dataKey="Transfer" stackId="a" fill="#6F6A64" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cw-panel rounded-sm p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold">IaaS VM Size Evaluation</h2>
          <p className="mt-1 text-xs text-[#A6A098]">
            Automatic comparison across Small, Medium, and Large VM tiers.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F2EEE6]/10 font-mono text-[10px] uppercase text-[#736E68]">
                  <th className="py-2">Tier</th>
                  <th className="py-2">Peak</th>
                  <th className="py-2">On-Demand</th>
                  <th className="py-2">Reserved</th>
                  <th className="py-2">Breach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]/07 font-mono">
                {estimate.iaasSizeComparison.map((s) => (
                  <tr key={s.vmKey}>
                    <td className="py-3 font-sans font-medium text-[#F2EEE6]">{s.label}</td>
                    <td className="py-3 text-[#A6A098]">{s.peakInstances}</td>
                    <td className="py-3 text-[#F2EEE6] tabular-nums">
                      {formatINR(s.onDemandComputeINR)}
                    </td>
                    <td className="py-3 text-[#FFB547] tabular-nums">
                      {formatINR(s.reservedComputeINR)}
                    </td>
                    <td className="py-3 text-[#FF8A65]">{s.slaBreachHours}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-[#736E68]">
            CloudWise evaluates all three VM sizes and automatically picks the lowest-cost tier for
            On-Demand IaaS and Reserved IaaS respectively.
          </p>
        </div>
      </div>

      {/* Detailed Ledger Table */}
      <div className="cw-panel mt-6 overflow-hidden rounded-sm">
        <div className="border-b border-[#F2EEE6]/09 px-6 py-4">
          <h2 className="font-display text-lg font-semibold">Detailed Monthly Cost Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#F2EEE6]/09 bg-[#141414] font-mono text-[10px] uppercase tracking-wider text-[#A6A098]">
                <th className="px-6 py-3">Model</th>
                <th className="px-4 py-3">Sizing</th>
                <th className="px-4 py-3 text-right">Compute</th>
                <th className="px-4 py-3 text-right">Storage</th>
                <th className="px-4 py-3 text-right">Transfer</th>
                <th className="px-4 py-3 text-right">Total / Mo</th>
                <th className="px-6 py-3 text-right">Delta vs Best</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EEE6]/07">
              {estimate.costComparison.map((m) => (
                <tr
                  key={m.id}
                  className={cn(
                    "transition-colors hover:bg-[#1C1C1C]",
                    m.isCheapest && "bg-[#211612]/60"
                  )}
                >
                  <td className="px-6 py-3.5 font-medium text-[#F2EEE6]">
                    <span className="inline-flex items-center gap-2">
                      {m.label}
                      {m.isCheapest && <Badge tone="orange">Best</Badge>}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-[#A6A098]">{m.instanceDetail}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#F2EEE6] tabular-nums">
                    {formatINR(m.computeCostINR)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#A6A098] tabular-nums">
                    {formatINR(m.storageCostINR)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#A6A098] tabular-nums">
                    {formatINR(m.transferCostINR)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#F2EEE6] tabular-nums">
                    {formatINR(m.totalMonthlyCostINR)}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                    {m.isCheapest ? (
                      <span className="text-[#FFB547]">Baseline</span>
                    ) : (
                      <span className="text-[#FF8A65]">+{formatINR(m.deltaVsCheapestINR)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* BONUS A & BONUS B */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bonus A: Break-even */}
        <section className="cw-panel rounded-sm p-6">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#FFB547]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFB547]">
              Bonus A · 48-Month Break-Even Analysis
            </span>
          </div>
          <h2 className="mt-2 font-display text-lg font-semibold">
            Cumulative Cost: On-Premise CapEx vs. Cloud OpEx
          </h2>
          <p className="mt-1 text-xs text-[#A6A098]">
            Upfront hardware ({formatINR(estimate.breakEven.upfrontCapexINR)}) for{" "}
            {estimate.breakEven.onPremServers} server(s) at Month 0 vs zero-CapEx monthly cloud.
          </p>

          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={breakEvenData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                <XAxis
                  dataKey="month"
                  stroke="#736E68"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => `M${v}`}
                />
                <YAxis
                  stroke="#736E68"
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatINR(Number(v))}
                  labelFormatter={(l) => `Month ${l}`}
                  contentStyle={{
                    backgroundColor: "#1A1A1A",
                    border: "1px solid rgba(242,238,230,0.16)",
                    borderRadius: 2,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="onPremiseCumulativeINR"
                  name="On-Premise"
                  stroke="#F2EEE6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="onDemandIaasCumulativeINR"
                  name="On-Demand IaaS"
                  stroke="#FF5722"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="reservedIaasCumulativeINR"
                  name="Reserved IaaS"
                  stroke="#FFB547"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="paasCumulativeINR"
                  name="PaaS"
                  stroke="#7E9C8B"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {[
              { label: "vs On-Demand", val: estimate.breakEven.breakEvenMonths.vsOnDemandIaas },
              { label: "vs Reserved", val: estimate.breakEven.breakEvenMonths.vsReservedIaas },
              { label: "vs PaaS", val: estimate.breakEven.breakEvenMonths.vsPaas },
              { label: "vs SaaS", val: estimate.breakEven.breakEvenMonths.vsSaas },
            ].map((b) => (
              <div key={b.label} className="rounded-sm border border-[#F2EEE6]/09 bg-[#141414] p-2.5">
                <p className="font-mono text-[10px] text-[#736E68]">{b.label}</p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-[#F2EEE6]">
                  {b.val !== null ? `Month ${b.val}` : "Cloud wins"}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bonus B: Mixed Reserved + On-Demand */}
        <section className="cw-panel rounded-sm p-6">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FF5722]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FF5722]">
              Bonus B · Mixed Reserved + On-Demand Optimizer
            </span>
          </div>
          <h2 className="mt-2 font-display text-lg font-semibold">
            Optimal Hybrid Capacity: {estimate.mixedIaas.reservedInstances} Reserved + Peak Burst
          </h2>
          <p className="mt-1 text-xs text-[#A6A098]">
            Using {estimate.mixedIaas.vmLabel}, reserve {estimate.mixedIaas.reservedInstances}{" "}
            instance(s) for steady baseline and burst up to {estimate.mixedIaas.maxOnDemandInstances}{" "}
            on-demand during peaks.
          </p>

          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mixedData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                <XAxis dataKey="hour" stroke="#736E68" tick={{ fontSize: 10 }} />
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
                <Bar dataKey="Reserved" stackId="mix" fill="#FFB547" />
                <Bar dataKey="OnDemand" name="On-Demand" stackId="mix" fill="#FF5722" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-sm border border-[#F2EEE6]/09 bg-[#141414] p-2.5">
              <p className="font-mono text-[10px] text-[#736E68]">Mixed Total</p>
              <p className="mt-0.5 font-mono font-semibold text-[#F2EEE6]">
                {formatINR(estimate.mixedIaas.totalMonthlyCostINR)}
              </p>
            </div>
            <div className="rounded-sm border border-[#F2EEE6]/09 bg-[#141414] p-2.5">
              <p className="font-mono text-[10px] text-[#736E68]">vs Pure OD</p>
              <p className="mt-0.5 font-mono font-semibold text-[#FFB547]">
                Save {formatINR(Math.max(0, estimate.mixedIaas.savingsVsPureOnDemandINR))}
              </p>
            </div>
            <div className="rounded-sm border border-[#F2EEE6]/09 bg-[#141414] p-2.5">
              <p className="font-mono text-[10px] text-[#736E68]">vs Pure Resv</p>
              <p className="mt-0.5 font-mono font-semibold text-[#FF8A65]">
                Save {formatINR(Math.max(0, estimate.mixedIaas.savingsVsPureReservedINR))}
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
