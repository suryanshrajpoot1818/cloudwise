"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  Database,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  GitCompareArrows,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Badge,
  ConfirmDialog,
  PageHeader,
  SkeletonCard,
} from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import { useCloudWise } from "@/hooks/useCloudWise";
import { formatINR, safeDateLabel } from "@/lib/format";
import type { SavedScenarioRecord } from "@/types/cloudwise";

export default function ScenariosPage() {
  const router = useRouter();
  const { setWorkload } = useCloudWise();
  const { pushToast } = useToast();

  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavedScenarioRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/scenarios");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load scenarios.");
      setConfigured(Boolean(data.configured));
      setScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not fetch saved scenarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCopyShareUrl = async (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast({ kind: "success", title: "Shareable link copied", description: url });
    } catch {
      pushToast({ kind: "info", title: "Shareable URL", description: url });
    }
  };

  const handleEditInAdvisor = (item: SavedScenarioRecord) => {
    setWorkload(item.workload);
    pushToast({
      kind: "info",
      title: `Loaded "${item.name}" into Cloud Advisor`,
      description: "Adjust inputs and save as a new run or compare scenarios.",
    });
    router.push("/advisor");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/scenarios/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed.");
      setScenarios((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      pushToast({ kind: "success", title: "Scenario deleted" });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        kind: "error",
        title: "Could not delete scenario",
        description: err instanceof Error ? err.message : "Database error.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Neon PostgreSQL Storage"
        title="Saved Scenarios"
        description="Every saved scenario is persisted in Neon PostgreSQL with its own shareable /scenario/[id] URL that survives restarts and redeployments."
        actions={
          <>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/16 px-4 py-2 text-xs font-medium text-[#F2EEE6] hover:bg-[#222222]"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Compare Two
            </Link>
            <Link
              href="/advisor"
              className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Scenario
            </Link>
          </>
        }
      />

      {error && (
        <div className="mb-6 rounded-sm border border-[#FF5722]/45 bg-[#281510] p-4 text-xs text-[#FF8A65]">
          {error}
        </div>
      )}

      {!configured && !loading && (
        <div className="cw-panel mb-6 rounded-sm border-[#FFB547]/40 p-6">
          <div className="flex items-start gap-3">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB547]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#F2EEE6]">
                DATABASE_URL is not configured yet
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#A6A098]">
                Add your free Neon PostgreSQL connection string as{" "}
                <code className="rounded-[2px] bg-[#242424] px-1.5 py-0.5 font-mono text-[#FFB547]">
                  DATABASE_URL
                </code>{" "}
                in <code className="font-mono text-[#F2EEE6]">.env.local</code> (or Vercel project
                environment variables). CloudWise creates the <code className="font-mono">scenarios</code>{" "}
                table automatically on first write or via{" "}
                <code className="font-mono">npm run db:push</code>.
              </p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SkeletonCard className="h-44" />
          <SkeletonCard className="h-44" />
        </div>
      ) : scenarios.length === 0 ? (
        <div className="cw-panel rounded-sm p-12 text-center">
          <Database className="mx-auto h-7 w-7 text-[#736E68]" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#F2EEE6]">
            No scenarios stored yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#A6A098]">
            Analyze a workload in the Cloud Advisor and click Save Scenario on the results page to
            create your first persistent shareable report.
          </p>
          <Link
            href="/advisor"
            className="mt-5 inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
          >
            Launch Cloud Advisor
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scenarios.map((item) => {
            const best = [...item.costComparison].sort(
              (a, b) => a.totalMonthlyCostINR - b.totalMonthlyCostINR
            )[0];
            return (
              <article key={item.id} className="cw-panel flex flex-col justify-between rounded-sm p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/scenario/${item.id}`}
                        className="font-display text-lg font-semibold text-[#F2EEE6] transition-colors hover:text-[#FF5722]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-[10px] text-[#736E68]">
                        ID: {item.id} · {safeDateLabel(item.createdAt)}
                      </p>
                    </div>
                    <Badge tone="orange">{item.recommendation.serviceModel}</Badge>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs text-[#A6A098]">
                    {item.workload.description}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#F2EEE6]/08 pt-3 text-xs">
                    <div>
                      <p className="font-mono text-[10px] text-[#736E68]">Best / Mo</p>
                      <p className="font-mono font-semibold text-[#FFB547] tabular-nums">
                        {best ? formatINR(best.totalMonthlyCostINR) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] text-[#736E68]">Peak RPS</p>
                      <p className="font-mono text-[#F2EEE6]">
                        {item.elasticity.summary.peakRps}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] text-[#736E68]">SLA Breach</p>
                      <p className="font-mono text-[#FF8A65]">
                        {item.elasticity.summary.slaBreachCount} hrs
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F2EEE6]/08 pt-3">
                  <Link
                    href={`/scenario/${item.id}`}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-[#242424] px-3 py-1.5 text-[11px] font-medium text-[#F2EEE6] hover:bg-[#303030]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopyShareUrl(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/12 px-3 py-1.5 text-[11px] text-[#A6A098] hover:text-[#F2EEE6]"
                  >
                    <Copy className="h-3 w-3" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEditInAdvisor(item)}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#F2EEE6]/12 px-3 py-1.5 text-[11px] text-[#A6A098] hover:text-[#F2EEE6]"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="ml-auto inline-flex items-center gap-1 rounded-sm border border-red-500/25 px-2.5 py-1.5 text-[11px] text-red-300 hover:bg-red-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete saved scenario?"
        description={`"${deleteTarget?.name ?? ""}" will be permanently removed from Neon PostgreSQL and its shareable URL will stop working.`}
        confirmLabel="Delete Permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
}
