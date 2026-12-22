"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  BookOpen,
  Database,
  GitCompareArrows,
  LayoutDashboard,
  Menu,
  Scale,
  Sparkles,
  X,
  ArrowUpRight,
} from "lucide-react";
import { APP_NAV_ITEMS } from "@/config/systemConfig";
import { cn, formatCompactINR } from "@/lib/format";
import { BrandMark } from "@/components/ui/Primitives";
import { useCloudWise } from "@/hooks/useCloudWise";

const ICONS = {
  LayoutDashboard,
  Sparkles,
  BarChart3,
  Activity,
  Database,
  GitCompareArrows,
  Scale,
  BookOpen,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { workload, estimate } = useCloudWise();

  return (
    <div className="min-h-screen bg-[#101010] text-[#F2EEE6]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[#F2EEE6]/09 bg-[#141414] lg:flex">
        <div className="flex h-16 items-center border-b border-[#F2EEE6]/08 px-5">
          <BrandMark />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.icon];
            const active =
              pathname === item.href ||
              (item.href !== "/overview" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-[#222222] text-[#F2EEE6]"
                    : "text-[#A6A098] hover:bg-[#1B1B1B] hover:text-[#F2EEE6]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-indicator"
                    className="absolute inset-y-1.5 left-0 w-[2px] bg-[#FF5722]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active ? "text-[#FF5722]" : "text-[#7D7770] group-hover:text-[#F2EEE6]"
                  )}
                />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Active workload mini status card */}
        <div className="border-t border-[#F2EEE6]/08 p-4">
          <div className="rounded-sm border border-[#F2EEE6]/10 bg-[#191919] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#FFB547]">
                Active Workload
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5722]" />
            </div>
            <p className="mt-1.5 truncate text-xs font-semibold text-[#F2EEE6]">
              {workload.appName}
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-[#F2EEE6]/07 pt-2">
              <span className="font-mono text-[10px] text-[#A6A098]">
                {estimate.recommendation.serviceModel} · {estimate.elasticity.summary.peakRps} RPS
              </span>
              <span className="font-mono text-xs font-semibold text-[#FF5722] tabular-nums">
                {formatCompactINR(estimate.cheapestModel.totalMonthlyCostINR)}/mo
              </span>
            </div>
            <Link
              href="/results"
              className="mt-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#F2EEE6]/80 transition-colors hover:text-[#FF5722]"
            >
              View Strategy <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <p className="mt-2.5 font-mono text-[10px] leading-relaxed text-[#736E68]">
            ABES Cloud simulated rate card. Not live AWS pricing.
          </p>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#F2EEE6]/09 bg-[#141414]/95 px-4 backdrop-blur-md lg:hidden">
        <BrandMark />
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#F2EEE6]/12 text-[#F2EEE6]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
        </button>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-68 flex-col border-r border-[#F2EEE6]/12 bg-[#141414]"
            >
              <div className="flex h-14 items-center justify-between border-b border-[#F2EEE6]/08 px-4">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="text-[#A6A098] hover:text-[#F2EEE6]"
                  aria-label="Close navigation menu"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                {APP_NAV_ITEMS.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm",
                        active
                          ? "border-l-2 border-[#FF5722] bg-[#222222] text-[#F2EEE6]"
                          : "text-[#A6A098] hover:bg-[#1C1C1C] hover:text-[#F2EEE6]"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", active && "text-[#FF5722]")} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main workspace area */}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
