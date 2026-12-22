"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
import { Badge, PageHeader, SkeletonCard } from "@/components/ui/Primitives";
import { formatCompactINR, formatHour, formatINR, formatNumber } from "@/lib/format";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function ComparePage() {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data.scenarios) ? (data.scenarios as SavedScenarioRecord[]) : [];
        setScenarios(list);
        if (list.length >= 1) setLeftId(list[0].id);
        if (list.length >= 2) setRightId(list[1].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const left = scenarios.find((s) => s.id === leftId);
  const right = scenarios.find((s) => s.id === rightId);

  const cheapestOf = (s: SavedScenarioRecord) =>
    [...s.costComparison].sort((a, b) => a.totalMonthlyCostINR - b.totalMonthlyCostINR)[0];

  const costOverlay =
    left && right
      ? left.costComparison.map((m) => {
          const rm = right.costComparison.find((x) => x.id === m.id);
          return {
            model: m.shortLabel,
            [left.name]: Math.round(m.totalMonthlyCostINR),
            [right.name]: Math.round(rm?.totalMonthlyCostINR ?? 0),
          };
        })
      : [];

  const trafficOverlay =
    left && right
      ? Array.from({ length: 24 }, (_, hour) => ({
          hour: formatHour(hour),
          [left.name]: left.workload.hourlyRps[hour] ?? 0,
          [right.name]: right.workload.hourlyRps[hour] ?? 0,
        }))
      : [];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Scenario Comparison"
        title="Side-by-Side Architecture Comparison"
        description="Select any two saved Neon PostgreSQL scenarios to compare workload size, traffic patterns, costs, elasticity savings, and SLA breach exposure."
      />

      {loading ? (
        <SkeletonCard className="h-48" />
      ) : scenarios.length < 2 ? (
        <div className="cw-panel rounded-sm p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-[#F2EEE6]">
            Save at least two scenarios to compare
          </h2>
          <p className="mx-auto mt-2 max-w-md text-xs text-[#A6A098]">
            You currently have {scenarios.length} saved scenario{scenarios.length === 1 ? "" : "s"}.
            Run two different workloads (e.g. College ERP vs Food Delivery) in the Cloud Advisor and save both.
          </p>
          <Link
            href="/advisor"
            className="mt-5 inline-block rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010]"
          >
            Create Another Scenario
          </Link>
        </div>
      ) : (
        <>
          <div className="cw-panel grid grid-cols-1 gap-4 rounded-sm p-5 md:grid-cols-2">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-wider text-[#FF5722]">
                Scenario A (Orange)
              </label>
              <select
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendation.serviceModel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-mono text-[10px] uppercase tracking-wider text-[#FFB547]">
                Scenario B (Amber)
              </label>
              <select
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FFB547] focus:outline-none"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.recommendation.serviceModel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {left && right && (
            <>
              <div className="cw-panel mt-6 overflow-hidden rounded-sm">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#F2EEE6]/10 bg-[#141414] font-mono text-[10px] uppercase text-[#A6A098]">
                      <th className="px-5 py-3">Dimension</th>
                      <th className="px-4 py-3 text-[#FF8A65]">{left.name}</th>
                      <th className="px-4 py-3 text-[#FFB547]">{right.name}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EEE6]/07">
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">Users</td>
                      <td className="px-4 py-3 font-mono">{formatNumber(left.workload.users)}</td>
                      <td className="px-4 py-3 font-mono">{formatNumber(right.workload.users)}</td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">Service / Deployment</td>
                      <td className="px-4 py-3">
                        <Badge tone="orange">{left.recommendation.serviceModel}</Badge>{" "}
                        <span className="text-[#A6A098]">{left.recommendation.deploymentModel}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="amber">{right.recommendation.serviceModel}</Badge>{" "}
                        <span className="text-[#A6A098]">{right.recommendation.deploymentModel}</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">Cheapest Monthly Cost</td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#F2EEE6]">
                        {formatINR(cheapestOf(left).totalMonthlyCostINR)} ({cheapestOf(left).shortLabel})
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#F2EEE6]">
                        {formatINR(cheapestOf(right).totalMonthlyCostINR)} ({cheapestOf(right).shortLabel})
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">Peak RPS / Max Instances</td>
                      <td className="px-4 py-3 font-mono">
                        {left.elasticity.summary.peakRps} RPS / {left.elasticity.summary.maxRequiredInstances} inst
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {right.elasticity.summary.peakRps} RPS / {right.elasticity.summary.maxRequiredInstances} inst
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">Elasticity Savings</td>
                      <td className="px-4 py-3 font-mono text-[#FFB547]">
                        {left.elasticity.summary.savingsPct}% ({formatINR(left.elasticity.summary.monthlySavingsINR)}/mo)
                      </td>
                      <td className="px-4 py-3 font-mono text-[#FFB547]">
                        {right.elasticity.summary.savingsPct}% ({formatINR(right.elasticity.summary.monthlySavingsINR)}/mo)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-3 text-[#A6A098]">SLA Breach Hours</td>
                      <td className="px-4 py-3 font-mono text-[#FF8A65]">
                        {left.elasticity.summary.slaBreachCount} hrs
                      </td>
                      <td className="px-4 py-3 font-mono text-[#FF8A65]">
                        {right.elasticity.summary.slaBreachCount} hrs
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="cw-panel rounded-sm p-6">
                  <h2 className="font-display text-lg font-semibold">Cost Model Comparison</h2>
                  <div className="mt-4 h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costOverlay}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                        <XAxis dataKey="model" stroke="#736E68" tick={{ fontSize: 10 }} />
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
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey={left.name} fill="#FF5722" radius={[2, 2, 0, 0]} />
                        <Bar dataKey={right.name} fill="#FFB547" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cw-panel rounded-sm p-6">
                  <h2 className="font-display text-lg font-semibold">24-Hour Traffic Curves</h2>
                  <div className="mt-4 h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trafficOverlay}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(242,238,230,0.07)" />
                        <XAxis dataKey="hour" stroke="#736E68" tick={{ fontSize: 10 }} />
                        <YAxis stroke="#736E68" tick={{ fontSize: 10 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#1A1A1A",
                            border: "1px solid rgba(242,238,230,0.16)",
                            borderRadius: 2,
                            fontSize: 12,
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Line type="monotone" dataKey={left.name} stroke="#FF5722" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey={right.name} stroke="#FFB547" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </AppShell>
  );
}
