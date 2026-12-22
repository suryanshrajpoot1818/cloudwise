"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, PageHeader } from "@/components/ui/Primitives";
import { useToast } from "@/components/ui/Toast";
import {
  TRAFFIC_PRESETS,
  WORKLOAD_CATEGORIES,
  WORKLOAD_TEMPLATES,
  WORKLOAD_TYPES,
} from "@/config/systemConfig";
import { useCloudWise } from "@/hooks/useCloudWise";
import { formatHour, formatINR, formatNumber, cn } from "@/lib/format";
import { workloadInputSchema } from "@/lib/validation/workloadSchema";
import type { WorkloadInput } from "@/types/cloudwise";

const STEPS = [
  { id: 1, label: "Workload Details" },
  { id: 2, label: "24-Hour Traffic" },
  { id: 3, label: "Infrastructure" },
  { id: 4, label: "Review & Generate" },
];

export default function AdvisorPage() {
  const router = useRouter();
  const { workload, setWorkload } = useCloudWise();
  const { pushToast } = useToast();

  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<WorkloadInput>(workload);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [plainText, setPlainText] = useState(
    "I am building a college ERP for 800 students. Traffic increases during attendance hours and examination periods. Data must stay on campus."
  );
  const [parsing, setParsing] = useState(false);
  const [parseNotice, setParseNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const applyTemplate = (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setDraft({
      ...tpl.defaultInput,
      hourlyRps: [...tpl.defaultInput.hourlyRps],
    });
    setErrors({});
    pushToast({
      kind: "info",
      title: `Loaded ${tpl.name} template`,
      description: "All 24 hourly request rates and infrastructure defaults populated.",
    });
  };

  const applyTrafficPreset = (presetId: string) => {
    const preset = TRAFFIC_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft((prev) => ({ ...prev, hourlyRps: [...preset.hourlyRps] }));
  };

  const handleHourRps = (hour: number, value: number) => {
    const safe = Number.isFinite(value) ? Math.max(0, Math.min(50_000, Math.round(value))) : 0;
    setDraft((prev) => {
      const next = [...prev.hourlyRps];
      next[hour] = safe;
      return { ...prev, hourlyRps: next };
    });
  };

  const handleParsePlainEnglish = async () => {
    if (plainText.trim().length < 8) {
      pushToast({ kind: "error", title: "Enter a short sentence describing your app." });
      return;
    }
    setParsing(true);
    setParseNotice(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: plainText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not parse prompt.");
      setDraft(data.parsed);
      setParseNotice(data.notice);
      setErrors({});
      pushToast({
        kind: "success",
        title: "Workload parsed into form fields",
        description: "Review each step or jump straight to Generate.",
      });
    } catch (err) {
      pushToast({
        kind: "error",
        title: "Parser error",
        description: err instanceof Error ? err.message : "Failed to parse prompt.",
      });
    } finally {
      setParsing(false);
    }
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 1) {
      if (draft.appName.trim().length < 2) {
        nextErrors.appName = "Application name must be at least 2 characters.";
      }
      if (draft.description.trim().length < 10) {
        nextErrors.description = "Provide at least 10 characters describing your workload.";
      }
      if (!Number.isFinite(draft.users) || draft.users < 1) {
        nextErrors.users = "Enter at least 1 active user.";
      }
    }
    if (targetStep === 3) {
      if (!Number.isFinite(draft.storageGB) || draft.storageGB < 0) {
        nextErrors.storageGB = "Storage must be 0 GB or higher.";
      }
      if (!Number.isFinite(draft.dataTransferGB) || draft.dataTransferGB < 0) {
        nextErrors.dataTransferGB = "Data transfer must be 0 GB or higher.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(4, s + 1));
    }
  };

  const handleGenerate = async () => {
    const parsed = workloadInputSchema.safeParse(draft);
    if (!parsed.success) {
      pushToast({
        kind: "error",
        title: "Please fix validation errors",
        description: "One or more workload fields are invalid.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Estimate API failed.");
      }
      setWorkload(parsed.data);
      pushToast({
        kind: "success",
        title: "Cloud strategy generated",
        description: `Analyzed ${parsed.data.appName} across all 5 cost models.`,
      });
      router.push("/results");
    } catch (err) {
      pushToast({
        kind: "error",
        title: "Estimation failed",
        description: err instanceof Error ? err.message : "Unexpected error.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const peakRps = Math.max(...draft.hourlyRps, 0);
  const avgRps = Math.round(draft.hourlyRps.reduce((a, b) => a + b, 0) / 24);
  const chartData = draft.hourlyRps.map((rps, hour) => ({
    hour: formatHour(hour),
    rps,
  }));

  return (
    <AppShell>
      <PageHeader
        eyebrow="Cloud Advisor"
        title="Workload Assessment"
        description="Configure your application profile, 24-hour request curve, and governance constraints to generate an explainable cloud strategy."
      />

      {/* Bonus D: Plain-English Workload Assistant */}
      <div className="cw-panel mb-6 rounded-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-[#FF5722]" />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFB547]">
              Bonus D · Plain-English Workload Parser
            </span>
          </div>
          <Badge tone="neutral">Optional · Card-Free Fallback</Badge>
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={plainText}
            onChange={(e) => setPlainText(e.target.value)}
            placeholder="Describe your startup app, user count, peaks, and campus constraints..."
            className="flex-1 rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 text-sm text-[#F2EEE6] placeholder:text-[#736E68] focus:border-[#FF5722] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleParsePlainEnglish}
            disabled={parsing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-sm border border-[#FF5722]/50 bg-[#FF5722]/15 px-4 py-2.5 text-xs font-semibold text-[#FF8A65] transition-colors hover:bg-[#FF5722] hover:text-[#101010] disabled:opacity-50"
          >
            {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Auto-Fill Form
          </button>
        </div>
        {parseNotice && (
          <p className="mt-2 font-mono text-[11px] text-[#A6A098]">{parseNotice}</p>
        )}
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => {
          const active = s.id === step;
          const done = s.id < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (s.id <= step || validateStep(step)) setStep(s.id);
              }}
              className={cn(
                "flex items-center gap-2.5 rounded-sm border px-3.5 py-3 text-left transition-colors",
                active
                  ? "border-[#FF5722]/60 bg-[#231712] text-[#F2EEE6]"
                  : done
                  ? "border-[#FFB547]/35 bg-[#1B1A16] text-[#F2EEE6]"
                  : "border-[#F2EEE6]/09 bg-[#151515] text-[#A6A098] hover:border-[#F2EEE6]/20"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] font-mono text-[11px] font-semibold",
                  active
                    ? "bg-[#FF5722] text-[#101010]"
                    : done
                    ? "bg-[#FFB547]/25 text-[#FFB547]"
                    : "bg-[#242424] text-[#A6A098]"
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : s.id}
              </span>
              <span className="truncate text-xs font-medium">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Step Body */}
      <div className="cw-panel-elevated rounded-sm p-6 sm:p-8">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A6A098]">
                  Quick-Start Templates
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {WORKLOAD_TEMPLATES.map((tpl) => {
                    const selected = draft.appName === tpl.defaultInput.appName;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl.id)}
                        className={cn(
                          "rounded-sm border p-3.5 text-left transition-colors",
                          selected
                            ? "border-[#FF5722]/60 bg-[#231712]"
                            : "border-[#F2EEE6]/10 bg-[#151515] hover:border-[#F2EEE6]/25"
                        )}
                      >
                        <p className="text-sm font-semibold text-[#F2EEE6]">{tpl.name}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#A6A098]">
                          {tpl.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Application / Startup Name
                  </label>
                  <input
                    type="text"
                    value={draft.appName}
                    onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  />
                  {errors.appName && (
                    <p className="mt-1 text-xs text-[#FF8A65]">{errors.appName}</p>
                  )}
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Number of Active Users
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    value={draft.users}
                    onChange={(e) =>
                      setDraft({ ...draft, users: Math.max(0, Number(e.target.value)) })
                    }
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 font-mono text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  />
                  {errors.users && <p className="mt-1 text-xs text-[#FF8A65]">{errors.users}</p>}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                  Workload Description
                </label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#FF8A65]">{errors.description}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Application Category
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value as WorkloadInput["category"] })
                    }
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  >
                    {WORKLOAD_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label} — {c.hint}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Workload Type
                  </label>
                  <select
                    value={draft.workloadType}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        workloadType: e.target.value as WorkloadInput["workloadType"],
                      })
                    }
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  >
                    {WORKLOAD_TYPES.map((w) => (
                      <option key={w.value} value={w.value}>
                        {w.label} — {w.hint}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">24-Hour Request Pattern</h2>
                  <p className="mt-1 text-xs text-[#A6A098]">
                    Choose a traffic preset or tune any individual hour in requests per second (RPS).
                  </p>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs">
                  <span className="text-[#A6A098]">
                    Peak: <strong className="text-[#FF5722]">{peakRps} RPS</strong>
                  </span>
                  <span className="text-[#A6A098]">
                    Avg: <strong className="text-[#FFB547]">{avgRps} RPS</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {TRAFFIC_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyTrafficPreset(preset.id)}
                    className="rounded-sm border border-[#F2EEE6]/14 bg-[#151515] px-3 py-1.5 text-xs font-medium text-[#F2EEE6] transition-colors hover:border-[#FF5722]/60 hover:text-[#FF8A65]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="h-[220px] w-full rounded-sm border border-[#F2EEE6]/09 bg-[#121212] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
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
                    <Bar dataKey="rps" name="Req / sec" fill="#FF5722" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {draft.hourlyRps.map((rps, hour) => (
                  <div
                    key={hour}
                    className="rounded-sm border border-[#F2EEE6]/10 bg-[#141414] p-2.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#A6A098]">
                      <span>{formatHour(hour)}</span>
                      <span className="text-[#F2EEE6]">{rps}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1000, peakRps + 200)}
                      value={rps}
                      onChange={(e) => handleHourRps(hour, Number(e.target.value))}
                      className="cw-slider mt-2 w-full"
                      aria-label={`Traffic RPS at hour ${hour}`}
                    />
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={rps}
                      onChange={(e) => handleHourRps(hour, Number(e.target.value))}
                      className="mt-1.5 w-full rounded-[2px] border border-[#F2EEE6]/10 bg-[#101010] px-1.5 py-1 font-mono text-[11px] text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Persistent Storage (GB-Month)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    value={draft.storageGB}
                    onChange={(e) =>
                      setDraft({ ...draft, storageGB: Math.max(0, Number(e.target.value)) })
                    }
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 font-mono text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  />
                  <p className="mt-1.5 font-mono text-[11px] text-[#736E68]">
                    ABES Rate: ₹2/GB-mo → {formatINR(draft.storageGB * 2)}/month
                  </p>
                  {errors.storageGB && (
                    <p className="mt-1 text-xs text-[#FF8A65]">{errors.storageGB}</p>
                  )}
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#A6A098]">
                    Monthly Data Transfer Out (GB)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    value={draft.dataTransferGB}
                    onChange={(e) =>
                      setDraft({ ...draft, dataTransferGB: Math.max(0, Number(e.target.value)) })
                    }
                    className="mt-2 w-full rounded-sm border border-[#F2EEE6]/14 bg-[#121212] px-3.5 py-2.5 font-mono text-sm text-[#F2EEE6] focus:border-[#FF5722] focus:outline-none"
                  />
                  <p className="mt-1.5 font-mono text-[11px] text-[#736E68]">
                    ABES Rate: ₹5/GB → {formatINR(draft.dataTransferGB * 5)}/month
                  </p>
                  {errors.dataTransferGB && (
                    <p className="mt-1 text-xs text-[#FF8A65]">{errors.dataTransferGB}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-sm border border-[#F2EEE6]/12 bg-[#141414] p-5">
                  <p className="font-display text-base font-semibold text-[#F2EEE6]">
                    Requires OS-Level Control?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A098]">
                    Root SSH access, custom kernel modules, legacy OS binaries, or low-level network tuning.
                  </p>
                  <div className="mt-4 flex gap-2">
                    {[
                      { label: "Yes — Prefer IaaS", val: true },
                      { label: "No — Managed OK", val: false },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setDraft({ ...draft, requiresOsControl: opt.val })}
                        className={cn(
                          "flex-1 rounded-sm border px-3 py-2 text-xs font-medium transition-colors",
                          draft.requiresOsControl === opt.val
                            ? "border-[#FF5722] bg-[#FF5722]/20 text-[#F2EEE6]"
                            : "border-[#F2EEE6]/12 bg-[#1A1A1A] text-[#A6A098] hover:text-[#F2EEE6]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-sm border border-[#F2EEE6]/12 bg-[#141414] p-5">
                  <p className="font-display text-base font-semibold text-[#F2EEE6]">
                    Must Data Remain On Campus?
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6A098]">
                    Strict institutional residency requiring Private or Hybrid deployment boundaries.
                  </p>
                  <div className="mt-4 flex gap-2">
                    {[
                      { label: "Yes — On Campus", val: true },
                      { label: "No — Flexible", val: false },
                    ].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setDraft({ ...draft, mustStayOnCampus: opt.val })}
                        className={cn(
                          "flex-1 rounded-sm border px-3 py-2 text-xs font-medium transition-colors",
                          draft.mustStayOnCampus === opt.val
                            ? "border-[#FFB547] bg-[#FFB547]/18 text-[#F2EEE6]"
                            : "border-[#F2EEE6]/12 bg-[#1A1A1A] text-[#A6A098] hover:text-[#F2EEE6]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-semibold">Review Workload Configuration</h2>
                <p className="mt-1 text-xs text-[#A6A098]">
                  Verify all inputs below before generating your full cloud recommendation, cost comparison, and elasticity simulation.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-sm border border-[#F2EEE6]/10 bg-[#141414] p-5">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#FFB547]">
                    Application Profile
                  </h3>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Name</dt>
                      <dd className="font-medium text-[#F2EEE6]">{draft.appName}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Active Users</dt>
                      <dd className="font-mono text-[#F2EEE6]">{formatNumber(draft.users)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Category</dt>
                      <dd className="text-[#F2EEE6]">{draft.category}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Workload Type</dt>
                      <dd className="text-[#F2EEE6]">{draft.workloadType}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-sm border border-[#F2EEE6]/10 bg-[#141414] p-5">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#FFB547]">
                    Traffic & Infrastructure
                  </h3>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Peak / Avg RPS</dt>
                      <dd className="font-mono text-[#FF5722]">
                        {peakRps} / {avgRps} req/s
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Storage</dt>
                      <dd className="font-mono text-[#F2EEE6]">
                        {formatNumber(draft.storageGB)} GB ({formatINR(draft.storageGB * 2)}/mo)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Transfer Out</dt>
                      <dd className="font-mono text-[#F2EEE6]">
                        {formatNumber(draft.dataTransferGB)} GB ({formatINR(draft.dataTransferGB * 5)}/mo)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#A6A098]">Constraints</dt>
                      <dd className="text-[#F2EEE6]">
                        {draft.requiresOsControl ? "OS Control" : "No OS Lock"} ·{" "}
                        {draft.mustStayOnCampus ? "On Campus" : "Cloud Flexible"}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F2EEE6]/10 pt-5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/15 px-4 py-2.5 text-xs font-medium text-[#F2EEE6] transition-colors hover:bg-[#222222] disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous Step
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-6 py-3 text-xs font-semibold text-[#101010] hover:bg-[#FF7043] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate Cloud Strategy
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
