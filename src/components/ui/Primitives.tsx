"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/format";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-sm border border-[#F2EEE6]/20 bg-[#1B1B1B] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
          <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" stroke="#F2EEE6" strokeWidth="1.5" strokeOpacity="0.85" />
          <path d="M12 3V12M20 7.5L12 12M4 7.5L12 12" stroke="#FF5722" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.2" fill="#FF5722" />
        </svg>
      </span>
      <span className="font-display text-sm font-semibold tracking-[0.18em] text-[#F2EEE6]">
        CLOUD<span className="text-[#FF5722]">WISE</span>
      </span>
    </Link>
  );
}

export function SectionEyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-[#FFB547]",
        className
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-[1px] bg-[#FF5722]" />
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "orange" | "amber" | "danger" | "emerald";
  className?: string;
}) {
  const tones = {
    neutral: "border-[#F2EEE6]/14 bg-[#242424] text-[#F2EEE6]",
    orange: "border-[#FF5722]/45 bg-[#FF5722]/15 text-[#FF8A65]",
    amber: "border-[#FFB547]/40 bg-[#FFB547]/12 text-[#FFB547]",
    danger: "border-red-500/45 bg-red-500/15 text-red-300",
    emerald: "border-emerald-400/35 bg-emerald-500/12 text-emerald-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  accent = false,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-sm border p-4 transition-colors duration-200",
        accent
          ? "border-[#FF5722]/45 bg-gradient-to-br from-[#2A1913] via-[#1C1614] to-[#151515]"
          : "border-[#F2EEE6]/10 bg-[#171717] hover:border-[#F2EEE6]/20"
      )}
    >
      {accent && (
        <div className="pointer-events-none absolute top-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#FF5722] via-[#FFB547] to-transparent" />
      )}
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A6A098]">{label}</p>
        {icon && <span className={cn("text-[#A6A098]", accent && "text-[#FF5722]")}>{icon}</span>}
      </div>
      <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#F2EEE6] tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#A6A098]">{hint}</p>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mb-8 flex flex-col justify-between gap-4 border-b border-[#F2EEE6]/10 pb-6 md:flex-row md:items-end"
    >
      <div className="max-w-2xl">
        <SectionEyebrow>{eyebrow}</SectionEyebrow>
        <h1 className="mt-2.5 font-display text-3xl font-semibold tracking-tight text-[#F2EEE6] md:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#A6A098] md:text-base">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </motion.div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
  loading = false,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-sm border border-[#F2EEE6]/16 bg-[#1B1B1B] p-6 shadow-2xl">
        <h2 className="font-display text-lg font-semibold text-[#F2EEE6]">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A6A098]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-sm border border-[#F2EEE6]/15 px-4 py-2 text-xs font-medium text-[#F2EEE6] transition-colors hover:bg-[#242424]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] transition-colors hover:bg-[#FF7043] disabled:opacity-50"
          >
            {loading ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-sm border border-[#F2EEE6]/08 bg-[#191919]",
        className
      )}
    />
  );
}
