"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Database,
  IndianRupee,
  Plus,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, MetricCard, PageHeader, SkeletonCard } from "@/components/ui/Primitives";
import { useCloudWise } from "@/hooks/useCloudWise";
import { formatCompactINR, formatINR, safeDateLabel } from "@/lib/format";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function OverviewPage() {
  const { workload, estimate } = useCloudWise();
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/scenarios")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load scenario metrics.");
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setDbConfigured(Boolean(data.configured));
        setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not reach scenarios API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totalScenarios = scenarios.length;
  const avgMonthlyCost =
    totalScenarios > 0
      ? scenarios.reduce((acc, s) => {
          const best = Math.min(...s.costComparison.map((c) => c.totalMonthlyCostINR));
          return acc + best;
        }, 0) / totalScenarios
      : 0;
  const totalPotentialSavings = scenarios.reduce(
    (acc, s) => acc + Math.max(0, s.elasticity.summary.monthlySavingsINR),
    0
  );
  const totalSlaBreaches = scenarios.reduce(
    (acc, s) => acc + s.elasticity.summary.slaBreachCount,
    0
  );

  return (
    <AppShell>
      <PageHeader
        eyebrow="Command Overview"
        title="Cloud Intelligence Workspace"
        description="Dynamic telemetry aggregated directly from your saved Neon PostgreSQL scenarios alongside your active assessment session."
        actions={
          <Link
            href="/advisor"
            className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-4 py-2.5 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Assessment
          </Link>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonCard className="h-28" />
          <SkeletonCard className="h-28" />
          <SkeletonCard className="h-28" />
          <SkeletonCard className="h-28" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Saved Scenarios"
            value={String(totalScenarios)}
            hint={dbConfigured ? "Persisted in Neon PostgreSQL" : "DATABASE_URL not configured"}
            icon={<Database className="h-4 w-4" />}
          />
          <MetricCard
            label="Avg Monthly Cost"
            value={totalScenarios > 0 ? formatCompactINR(avgMonthlyCost) : "—"}
            hint={totalScenarios > 0 ? "Lowest-cost model across saved runs" : "Save a scenario to compute"}
            icon={<IndianRupee className="h-4 w-4" />}
          />
          <MetricCard
            label="Potential Savings"
            value={totalScenarios > 0 ? formatCompactINR(totalPotentialSavings) : "—"}
            hint="Cumulative monthly elasticity gain"
            accent={totalScenarios > 0}
            icon={<TrendingDown className="h-4 w-4" />}
          />
          <MetricCard
            label="Simulated SLA Breaches"
            value={totalScenarios > 0 ? String(totalSlaBreaches) : "—"}
            hint="Total breach hours across saved runs"
            icon={<AlertTriangle className="h-4 w-4" />}
          />
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-sm border border-[#FF5722]/40 bg-[#261510] p-4 text-xs text-[#FF8A65]">
          {error}
        </div>
      )}

      {/* Active session preview + database onboarding */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="cw-panel rounded-sm p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFB547]">
              Current Session Draft
            </span>
            <Badge tone="orange">{estimate.recommendation.serviceModel}</Badge>
          </div>
          <h2 className="mt-3 font-display text-xl font-semibold text-[#F2EEE6]">
            {workload.appName}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A6A098]">{workload.description}</p>

          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[#F2EEE6]/08 pt-4 text-xs">
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#736E68]">Deployment</dt>
              <dd className="mt-0.5 font-medium text-[#F2EEE6]">
                {estimate.recommendation.deploymentModel}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#736E68]">Best Monthly</dt>
              <dd className="mt-0.5 font-mono font-semibold text-[#FF5722]">
                {formatINR(estimate.cheapestModel.totalMonthlyCostINR)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#736E68]">Peak RPS</dt>
              <dd className="mt-0.5 font-mono text-[#F2EEE6]">
                {estimate.elasticity.summary.peakRps} req/s
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-[#736E68]">SLA Breaches</dt>
              <dd className="mt-0.5 font-mono text-[#FFB547]">
                {estimate.elasticity.summary.slaBreachCount} hrs
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link
              href="/results"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              Open Strategy <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/simulator"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/16 px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              <Activity className="h-3.5 w-3.5" />
              Elasticity Lab
            </Link>
          </div>
        </section>

        <section className="cw-panel rounded-sm p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A6A098]">
                Persistent Scenarios
              </span>
              <h2 className="mt-1 font-display text-xl font-semibold">Recent Saved Runs</h2>
            </div>
            <Link
              href="/scenarios"
              className="font-mono text-xs text-[#FF5722] hover:text-[#FFB547]"
            >
              View All →
            </Link>
          </div>

          {!loading && scenarios.length === 0 ? (
            <div className="mt-6 rounded-sm border border-dashed border-[#F2EEE6]/14 bg-[#141414] p-8 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-[#FFB547]" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#F2EEE6]">
                {dbConfigured ? "No saved scenarios yet" : "Connect Neon PostgreSQL to persist runs"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#A6A098]">
                {dbConfigured
                  ? "Run the Cloud Advisor and save your first workload strategy to unlock shareable links and side-by-side scenario comparison."
                  : "Everything works live right now. To enable persistent saving across restarts and shareable /scenario/[id] URLs, add DATABASE_URL to your .env.local or Vercel settings."}
              </p>
              <Link
                href="/advisor"
                className="mt-5 inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
              >
                Analyze First Workload <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#F2EEE6]/08">
              {scenarios.slice(0, 5).map((item) => {
                const best = [...item.costComparison].sort(
                  (a, b) => a.totalMonthlyCostINR - b.totalMonthlyCostINR
                )[0];
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/scenario/${item.id}`}
                        className="text-sm font-semibold text-[#F2EEE6] hover:text-[#FF5722]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-[#736E68]">
                        {safeDateLabel(item.createdAt)} · {item.recommendation.serviceModel} on{" "}
                        {item.recommendation.deploymentModel}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#FFB547] tabular-nums">
                        {best ? `${formatINR(best.totalMonthlyCostINR)}/mo` : "—"}
                      </span>
                      <Badge
                        tone={item.elasticity.summary.slaBreachCount > 0 ? "danger" : "emerald"}
                      >
                        {item.elasticity.summary.slaBreachCount} breach
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
