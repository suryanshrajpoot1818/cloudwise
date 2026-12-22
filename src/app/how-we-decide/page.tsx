import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, PageHeader } from "@/components/ui/Primitives";
import { ABES_CLOUD_RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudRates";
import { RECOMMENDATION_RULES } from "@/lib/recommendations/engine";

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter((r) => r.category === "service");
  const deploymentRules = RECOMMENDATION_RULES.filter((r) => r.category === "deployment");

  return (
    <AppShell>
      <PageHeader
        eyebrow="Explainable Architecture"
        title="How We Decide"
        description="Every CloudWise recommendation comes straight from this auditable, deterministic rule table. Zero hidden ML weights, zero arbitrary guesses."
      />

      <div className="space-y-8">
        {/* Service Rules */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[#F2EEE6]">
            A. Service Model Rules (IaaS · PaaS · SaaS)
          </h2>
          <p className="mt-1 text-xs text-[#A6A098]">
            Rules are evaluated against your workload inputs and 24-hour traffic profile. Highest
            combined score wins, with a strict hard override requiring IaaS whenever OS-level
            control is selected.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {serviceRules.map((rule) => (
              <div key={rule.id} className="cw-panel rounded-sm p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#A6A098]">{rule.id}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone="orange">{rule.target}</Badge>
                    <span className="font-mono text-[11px] text-[#FFB547]">+{rule.weight} pts</span>
                  </div>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-[#F2EEE6]">
                  {rule.title}
                </h3>
                <code className="mt-2 block rounded-[2px] border border-[#F2EEE6]/08 bg-[#121212] px-2.5 py-1.5 font-mono text-[11px] text-[#FFB547]">
                  IF {rule.condition}
                </code>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A6A098]">{rule.reason}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Deployment Rules */}
        <section>
          <h2 className="font-display text-xl font-semibold text-[#F2EEE6]">
            B. Deployment Model Rules (Public · Private · Hybrid · Community)
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {deploymentRules.map((rule) => (
              <div key={rule.id} className="cw-panel rounded-sm p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#A6A098]">{rule.id}</span>
                  <div className="flex items-center gap-2">
                    <Badge tone="amber">{rule.target}</Badge>
                    <span className="font-mono text-[11px] text-[#FFB547]">+{rule.weight} pts</span>
                  </div>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-[#F2EEE6]">
                  {rule.title}
                </h3>
                <code className="mt-2 block rounded-[2px] border border-[#F2EEE6]/08 bg-[#121212] px-2.5 py-1.5 font-mono text-[11px] text-[#FFB547]">
                  IF {rule.condition}
                </code>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A6A098]">{rule.reason}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Rate Card Ledger */}
        <section className="cw-panel overflow-hidden rounded-sm">
          <div className="border-b border-[#F2EEE6]/09 px-6 py-4">
            <h2 className="font-display text-lg font-semibold">
              C. Centralized ABES Cloud Rate Card & System Parameters
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#736E68]">
              Source: src/config/cloudRates.ts (Simulated Hackathon Pricing)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#F2EEE6]/09 bg-[#141414] font-mono text-[10px] uppercase text-[#A6A098]">
                  <th className="px-6 py-3">Resource</th>
                  <th className="px-4 py-3">Specification</th>
                  <th className="px-4 py-3">Rate</th>
                  <th className="px-6 py-3">Capacity / Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]/07 font-mono">
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">IaaS VM Small</td>
                  <td className="px-4 py-3 text-[#A6A098]">2 vCPU · 4 GB RAM</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹4 / hour</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">100 RPS</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">IaaS VM Medium</td>
                  <td className="px-4 py-3 text-[#A6A098]">4 vCPU · 8 GB RAM</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹8 / hour</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">200 RPS</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">IaaS VM Large</td>
                  <td className="px-4 py-3 text-[#A6A098]">8 vCPU · 16 GB RAM</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹16 / hour</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">400 RPS</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">Reserved IaaS</td>
                  <td className="px-4 py-3 text-[#A6A098]">All 720 hrs/month</td>
                  <td className="px-4 py-3 text-[#FF8A65]">40% discount</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">Same capacity as on-demand</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">PaaS App Instance</td>
                  <td className="px-4 py-3 text-[#A6A098]">Managed runtime</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹6 / hour</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">150 RPS (1 unit steps)</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">SaaS</td>
                  <td className="px-4 py-3 text-[#A6A098]">Per-seat license</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹150 / user / mo</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">Unlimited RPS</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">On-Premise Server</td>
                  <td className="px-4 py-3 text-[#A6A098]">VM Large equiv</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹2,40,000 / 36m + ₹3,000/mo</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">400 RPS per server</td>
                </tr>
                <tr>
                  <td className="px-6 py-3 font-sans text-[#F2EEE6]">Storage & Egress</td>
                  <td className="px-4 py-3 text-[#A6A098]">GB-month / Outbound</td>
                  <td className="px-4 py-3 text-[#FFB547]">₹2 / GB · ₹5 / GB</td>
                  <td className="px-6 py-3 text-[#F2EEE6]">
                    Target util {SYSTEM_PARAMETERS.targetUtilization * 100}% · Min{" "}
                    {SYSTEM_PARAMETERS.minInstances} · Delay {SYSTEM_PARAMETERS.scaleUpDelayHours}h
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#F2EEE6]/08 bg-[#141414] px-6 py-3 font-mono text-[11px] text-[#A6A098]">
            Instance Formula: max({SYSTEM_PARAMETERS.minInstances}, ceil(RPS / (instanceCapacity ×{" "}
            {SYSTEM_PARAMETERS.targetUtilization.toFixed(2)}))) · Month ={" "}
            {ABES_CLOUD_RATE_CARD.daysPerMonth} days ({ABES_CLOUD_RATE_CARD.hoursPerMonth} hours)
          </div>
        </section>
      </div>
    </AppShell>
  );
}
