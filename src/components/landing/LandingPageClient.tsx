"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Cpu,
  Database,
  GitCompareArrows,
  Layers,
  Lock,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { BrandMark, SectionEyebrow } from "@/components/ui/Primitives";
import { CloudEcosystem3D } from "@/components/landing/CloudEcosystem3D";
import { ABES_CLOUD_RATE_CARD } from "@/config/cloudRates";
import { formatINR } from "@/lib/format";
import { WORKLOAD_TEMPLATES } from "@/config/systemConfig";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";

const previewEstimate = buildFullEstimate(WORKLOAD_TEMPLATES[1].defaultInput);

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45 },
};

export function LandingPageClient() {
  return (
    <div className="min-h-screen bg-[#101010] text-[#F2EEE6]">
      {/* Minimal Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-[#F2EEE6]/08 bg-[#101010]/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandMark />
          <nav className="hidden items-center gap-7 text-sm text-[#A6A098] md:flex">
            <Link href="/overview" className="transition-colors hover:text-[#F2EEE6]">
              Dashboard
            </Link>
            <Link href="/advisor" className="transition-colors hover:text-[#F2EEE6]">
              Advisor
            </Link>
            <Link href="/costs" className="transition-colors hover:text-[#F2EEE6]">
              Cost Engine
            </Link>
            <Link href="/simulator" className="transition-colors hover:text-[#F2EEE6]">
              Elasticity Lab
            </Link>
            <Link href="/how-we-decide" className="transition-colors hover:text-[#F2EEE6]">
              How We Decide
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/scenarios"
              className="hidden text-xs font-medium text-[#A6A098] transition-colors hover:text-[#F2EEE6] sm:inline-block"
            >
              Scenarios
            </Link>
            <Link
              href="/advisor"
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#FF5722] px-4 py-2 text-xs font-semibold text-[#101010] transition-colors hover:bg-[#FF7043]"
            >
              Launch Advisor
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="cw-grid-bg relative overflow-hidden border-b border-[#F2EEE6]/08">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-22">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6"
          >
            <SectionEyebrow>Cloud Infrastructure Intelligence</SectionEyebrow>
            <h1 className="cw-text-metallic mt-5 font-display text-4xl leading-[1.03] font-semibold tracking-tight sm:text-6xl">
              Your workload.
              <br />
              The right cloud.
              <br />
              <span className="text-[#FF5722]" style={{ WebkitTextFillColor: "#FF5722" }}>
                The smartest cost.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A6A098] sm:text-lg">
              Model your infrastructure, compare cloud economics, and discover the optimal
              deployment strategy — before spending a single rupee.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/advisor"
                className="group inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-6 py-3.5 text-sm font-semibold text-[#101010] transition-all hover:bg-[#FF7043]"
              >
                Analyze My Workload
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/simulator"
                className="inline-flex items-center gap-2 rounded-sm border border-[#F2EEE6]/18 bg-[#191919] px-6 py-3.5 text-sm font-medium text-[#F2EEE6] transition-colors hover:border-[#F2EEE6]/35 hover:bg-[#222222]"
              >
                Explore The Simulator
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#F2EEE6]/10 pt-6">
              <div>
                <p className="font-mono text-xl font-semibold text-[#F2EEE6] tabular-nums">5</p>
                <p className="mt-0.5 text-xs text-[#A6A098]">Cost Models Compared</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#FFB547] tabular-nums">24h</p>
                <p className="mt-0.5 text-xs text-[#A6A098]">Elasticity Simulation</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#FF5722] tabular-nums">12</p>
                <p className="mt-0.5 text-xs text-[#A6A098]">Transparent Rules</p>
              </div>
            </div>

            <p className="mt-5 font-mono text-[11px] text-[#736E68]">
              Powered by the fictional ABES Cloud rate card. All costs are simulated.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <CloudEcosystem3D />
          </motion.div>
        </div>

        {/* Animated Infrastructure Flow Strip */}
        <div className="border-t border-[#F2EEE6]/08 bg-[#141414]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 font-mono text-[11px] tracking-[0.14em] text-[#A6A098] sm:px-6 lg:px-8">
            <span className="text-[#F2EEE6]">01 · WORKLOAD PROFILE</span>
            <span className="hidden text-[#FF5722] sm:inline">────►</span>
            <span className="text-[#F2EEE6]">02 · RULE ENGINE</span>
            <span className="hidden text-[#FF5722] sm:inline">────►</span>
            <span className="text-[#F2EEE6]">03 · ABES RATE LEDGER</span>
            <span className="hidden text-[#FF5722] sm:inline">────►</span>
            <span className="text-[#F2EEE6]">04 · 24H ELASTICITY LAB</span>
            <span className="hidden text-[#FF5722] sm:inline">────►</span>
            <span className="text-[#FFB547]">05 · OPTIMAL STRATEGY</span>
          </div>
        </div>
      </section>

      {/* HOW CLOUDWISE WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div {...fadeUp} className="max-w-2xl">
          <SectionEyebrow>How CloudWise Works</SectionEyebrow>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            From raw traffic assumptions to boardroom-ready cloud economics.
          </h2>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              icon: Sparkles,
              title: "Describe Workload",
              desc: "Select a startup template, enter users, storage, egress, OS/campus constraints, and a 24-hour RPS curve.",
            },
            {
              step: "02",
              icon: Scale,
              title: "Transparent Rules",
              desc: "12 auditable rules recommend IaaS, PaaS, or SaaS plus Public, Private, Hybrid, or Community deployment.",
            },
            {
              step: "03",
              icon: BarChart3,
              title: "Five-Way Costing",
              desc: "Compare On-Demand IaaS, Reserved IaaS, PaaS, SaaS, On-Premise, and optimal Reserved + On-Demand mixes.",
            },
            {
              step: "04",
              icon: Activity,
              title: "Simulate Elasticity",
              desc: "Play back all 24 hours with a realistic 1-hour scale-up delay and surface every SLA breach hour honestly.",
            },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
              className="cw-panel group rounded-sm p-6 transition-colors hover:border-[#FF5722]/40"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#FF5722]">{item.step}</span>
                <item.icon className="h-4.5 w-4.5 text-[#A6A098] transition-colors group-hover:text-[#FFB547]" />
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold text-[#F2EEE6]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A6A098]">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SERVICE & DEPLOYMENT MODELS */}
      <section className="border-y border-[#F2EEE6]/08 bg-[#141414]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
            <motion.div {...fadeUp}>
              <SectionEyebrow>Service Models</SectionEyebrow>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">
                Match responsibility to team velocity.
              </h2>
              <div className="mt-8 space-y-3">
                {[
                  {
                    icon: Cpu,
                    name: "IaaS — Virtual Machines",
                    rate: "₹4 / ₹8 / ₹16 per hr",
                    body: "Small (100 RPS), Medium (200 RPS), and Large (400 RPS). Full OS control and 40% Reserved discounts.",
                  },
                  {
                    icon: Layers,
                    name: "PaaS — Managed App Units",
                    rate: "₹6 per hr · 150 RPS",
                    body: "Zero OS patching. Scales one instance at a time to trim idle capacity on bursty workloads.",
                  },
                  {
                    icon: Zap,
                    name: "SaaS — Per-Seat Subscription",
                    rate: "₹150 / user / month",
                    body: "Unlimited request capacity with zero ops overhead for ready-to-use business requirements.",
                  },
                ].map((m) => (
                  <div key={m.name} className="cw-panel flex gap-4 rounded-sm p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#FF5722]/35 bg-[#FF5722]/12 text-[#FF5722]">
                      <m.icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-[#F2EEE6]">
                          {m.name}
                        </h3>
                        <span className="font-mono text-xs text-[#FFB547]">{m.rate}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#A6A098]">{m.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div {...fadeUp}>
              <SectionEyebrow>Deployment Models</SectionEyebrow>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">
                Place data where governance requires.
              </h2>
              <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    icon: Server,
                    name: "Public Cloud",
                    desc: "Best when no campus residency rule restricts workloads and elasticity comes first.",
                  },
                  {
                    icon: Lock,
                    name: "Private Cloud",
                    desc: "Strict on-campus residency with steady demand kept inside local infrastructure.",
                  },
                  {
                    icon: GitCompareArrows,
                    name: "Hybrid Cloud",
                    desc: "Sensitive records remain on campus while peak traffic bursts into Public Cloud.",
                  },
                  {
                    icon: ShieldCheck,
                    name: "Community Cloud",
                    desc: "Shared infrastructure for consortiums with common academic or regulatory mandates.",
                  },
                ].map((d) => (
                  <div key={d.name} className="cw-panel rounded-sm p-5">
                    <d.icon className="h-5 w-5 text-[#FFB547]" />
                    <h3 className="mt-4 font-display text-base font-semibold text-[#F2EEE6]">
                      {d.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A6A098]">{d.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* COST & ELASTICITY LIVE PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <motion.div {...fadeUp} className="cw-panel-elevated rounded-sm p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <SectionEyebrow>Live Cost Intelligence Preview</SectionEyebrow>
                <h3 className="mt-2 font-display text-xl font-semibold">
                  {previewEstimate.workload.appName} — 5-Model Monthly Comparison
                </h3>
              </div>
              <Link
                href="/costs"
                className="font-mono text-xs text-[#FF5722] transition-colors hover:text-[#FFB547]"
              >
                Open Full Matrix →
              </Link>
            </div>
            <p className="mt-1 text-xs text-[#A6A098]">
              Calculated live from the Food Delivery template ({previewEstimate.workload.users.toLocaleString("en-IN")} users ·{" "}
              {previewEstimate.elasticity.summary.peakRps} RPS peak ·{" "}
              {previewEstimate.workload.storageGB} GB storage ·{" "}
              {previewEstimate.workload.dataTransferGB} GB transfer).
            </p>

            <div className="mt-6 space-y-3.5">
              {previewEstimate.costComparison.map((model) => {
                const max = previewEstimate.mostExpensiveModel.totalMonthlyCostINR || 1;
                const widthPct = Math.max(4, (model.totalMonthlyCostINR / max) * 100);
                return (
                  <div key={model.id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-[#F2EEE6]">
                        {model.label}
                        {model.isCheapest && (
                          <span className="rounded-[2px] bg-[#FF5722]/20 px-1.5 py-0.5 font-mono text-[10px] text-[#FF8A65]">
                            LOWEST
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[#F2EEE6] tabular-nums">
                        {formatINR(model.totalMonthlyCostINR)}/mo
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-[1px] bg-[#242424]">
                      <div
                        className="h-full transition-all duration-700"
                        style={{
                          width: `${widthPct}%`,
                          background: model.isCheapest
                            ? "linear-gradient(90deg, #FF5722, #FFB547)"
                            : "#4A4641",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          <motion.div {...fadeUp} className="cw-panel-elevated flex flex-col justify-between rounded-sm p-6 lg:col-span-5">
            <div>
              <SectionEyebrow>Elasticity Lab Preview</SectionEyebrow>
              <h3 className="mt-2 font-display text-xl font-semibold">
                Fixed Peak vs. Elastic Scaling
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A6A098]">
                Every hour applies the exact formula{" "}
                <code className="rounded-[2px] bg-[#242424] px-1.5 py-0.5 font-mono text-xs text-[#FFB547]">
                  ceil(RPS / (cap × 0.70))
                </code>{" "}
                with a 1-hour scale-up delay so sudden bursts never hide SLA risk.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-sm border border-[#F2EEE6]/10 bg-[#151515] p-3.5">
                  <p className="font-mono text-[10px] tracking-widest text-[#A6A098]">
                    MONTHLY SAVINGS
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#FFB547] tabular-nums">
                    {formatINR(previewEstimate.elasticity.summary.monthlySavingsINR)}
                  </p>
                </div>
                <div className="rounded-sm border border-[#FF5722]/35 bg-[#241612] p-3.5">
                  <p className="font-mono text-[10px] tracking-widest text-[#FF8A65]">
                    SLA BREACH HRS
                  </p>
                  <p className="mt-1 font-mono text-xl font-semibold text-[#F2EEE6] tabular-nums">
                    {previewEstimate.elasticity.summary.slaBreachCount} hrs
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-sm border border-[#F2EEE6]/08 bg-[#141414] p-3">
                <div className="flex items-end gap-1" style={{ height: "54px" }}>
                  {previewEstimate.elasticity.hours.map((pt) => {
                    const hPct = Math.max(
                      12,
                      (pt.requiredInstances / (previewEstimate.elasticity.summary.fixedInstances || 1)) * 100
                    );
                    return (
                      <div
                        key={pt.hour}
                        className="flex-1 rounded-[1px]"
                        style={{
                          height: `${hPct}%`,
                          backgroundColor: pt.isSlaBreach ? "#FF5722" : "rgba(242,238,230,0.28)",
                        }}
                        title={`${pt.hourLabel} — ${pt.rps} RPS${pt.isSlaBreach ? " (SLA Breach)" : ""}`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <Link
              href="/simulator"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-sm border border-[#FF5722]/50 bg-[#FF5722]/12 px-4 py-2.5 text-xs font-semibold text-[#FF8A65] transition-colors hover:bg-[#FF5722] hover:text-[#101010]"
            >
              Launch Interactive 24-Hour Playback
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* WHY CLOUDWISE */}
      <section className="border-t border-[#F2EEE6]/08 bg-[#141414]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            {[
              {
                icon: Database,
                title: "Persistent Scenarios via Neon",
                body: "Save workload runs to PostgreSQL, reload them across restarts, and share clean URLs like /scenario/abc123.",
              },
              {
                icon: Scale,
                title: "Zero Black-Box Recommendations",
                body: "Every decision exposes the exact condition, weight, and engineering trade-off on our How We Decide page.",
              },
              {
                icon: BarChart3,
                title: "Bonus Engineering Included",
                body: "48-month break-even curves, Mixed Reserved + On-Demand optimization, PDF report export, and plain-English parsing.",
              },
            ].map((item) => (
              <div key={item.title} className="border-l border-[#FF5722]/40 pl-5">
                <item.icon className="h-5 w-5 text-[#FF5722]" />
                <h3 className="mt-3 font-display text-lg font-semibold text-[#F2EEE6]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A6A098]">{item.body}</p>
              </div>
            ))}
          </div>

          {/* CTA BAND */}
          <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-sm border border-[#F2EEE6]/14 bg-gradient-to-r from-[#221915] via-[#1A1A1A] to-[#151515] p-8 md:flex-row md:items-center md:p-10">
            <div>
              <SectionEyebrow>ABES Cloud Hackathon 2026</SectionEyebrow>
              <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
                Every workload has an optimal cloud.
              </h2>
              <p className="mt-1.5 text-sm text-[#A6A098]">
                Run a full assessment in under 60 seconds — no sign-up required.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-6 py-3 text-sm font-semibold text-[#101010] transition-colors hover:bg-[#FF7043]"
              >
                Analyze My Workload
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/overview"
                className="rounded-sm border border-[#F2EEE6]/18 px-5 py-3 text-sm font-medium text-[#F2EEE6] transition-colors hover:bg-[#242424]"
              >
                Open Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#F2EEE6]/08 bg-[#101010]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[#736E68] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandMark />
            <span className="hidden sm:inline">|</span>
            <span>Simulated using {ABES_CLOUD_RATE_CARD.providerLabel}.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/how-we-decide" className="hover:text-[#F2EEE6]">
              Rules
            </Link>
            <Link href="/about" className="hover:text-[#F2EEE6]">
              Architecture
            </Link>
            <Link href="/health" className="font-mono hover:text-[#FFB547]">
              /health
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
