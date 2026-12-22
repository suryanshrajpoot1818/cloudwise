import React from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge, PageHeader } from "@/components/ui/Primitives";

const API_ENDPOINTS = [
  { method: "GET", path: "/health", desc: "Submission health check returning status, roll_no, problem (2), and real Git commit SHA." },
  { method: "POST", path: "/api/estimate", desc: "Full workload calculation: recommendation, 5 monthly costs, elasticity simulation, mixed IaaS, and break-even." },
  { method: "GET", path: "/api/scenarios", desc: "List all saved scenarios from Neon PostgreSQL ordered newest first." },
  { method: "POST", path: "/api/scenarios", desc: "Persist a new scenario to Neon PostgreSQL and return a shareable /scenario/[id] link." },
  { method: "GET", path: "/api/scenarios/[id]", desc: "Retrieve one saved scenario by unique ID." },
  { method: "PATCH", path: "/api/scenarios/[id]", desc: "Update a saved scenario name or workload inputs and recompute results." },
  { method: "DELETE", path: "/api/scenarios/[id]", desc: "Permanently delete a saved scenario from Neon PostgreSQL." },
  { method: "GET", path: "/api/scenarios/compare?left=A&right=B", desc: "Compare two saved scenarios side by side with efficiency insights." },
  { method: "POST", path: "/api/parse-workload", desc: "Bonus D: parse plain-English description via Hugging Face API or local rule fallback." },
];

export default function AboutPage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Architecture & Documentation"
        title="System Architecture & Zero-Cost Cloud Design"
        description="Complete technical breakdown of CloudWise for the ABES Cloud Hackathon 2026 viva — including deployment layers, 800-user scaling, and REST API reference."
      />

      {/* Architecture Diagram SVG */}
      <section className="cw-panel rounded-sm p-6">
        <h2 className="font-display text-lg font-semibold">Serverless Deployment Topology</h2>
        <div className="mt-5 overflow-x-auto">
          <svg
            viewBox="0 0 920 260"
            className="w-full min-w-[680px]"
            fill="none"
            aria-label="CloudWise architecture diagram"
          >
            <rect x="0" y="0" width="920" height="260" fill="#121212" rx="4" />
            {/* Client */}
            <rect x="28" y="80" width="170" height="100" rx="3" fill="#1C1C1C" stroke="#F2EEE6" strokeOpacity="0.24" />
            <text x="113" y="114" fill="#FFB547" fontSize="10" fontFamily="monospace" textAnchor="middle">CLIENT LAYER</text>
            <text x="113" y="136" fill="#F2EEE6" fontSize="14" fontWeight="600" textAnchor="middle">Browser / Mobile</text>
            <text x="113" y="156" fill="#A6A098" fontSize="11" textAnchor="middle">React 19 · Recharts</text>

            {/* Arrow 1 */}
            <line x1="198" y1="130" x2="262" y2="130" stroke="#FF5722" strokeWidth="2" />
            <polygon points="262,125 272,130 262,135" fill="#FF5722" />
            <text x="234" y="118" fill="#A6A098" fontSize="9" fontFamily="monospace" textAnchor="middle">HTTPS</text>

            {/* Vercel Edge / Next.js */}
            <rect x="272" y="42" width="330" height="176" rx="3" fill="#1A1816" stroke="#FF5722" strokeOpacity="0.55" />
            <text x="437" y="68" fill="#FF8A65" fontSize="10" fontFamily="monospace" textAnchor="middle">VERCEL (PAAS · HOBBY FREE TIER)</text>

            <rect x="294" y="84" width="134" height="114" rx="2" fill="#232323" stroke="#F2EEE6" strokeOpacity="0.16" />
            <text x="361" y="114" fill="#F2EEE6" fontSize="12" fontWeight="600" textAnchor="middle">Next.js Frontend</text>
            <text x="361" y="134" fill="#A6A098" fontSize="10" textAnchor="middle">App Router SSR/CSR</text>
            <text x="361" y="150" fill="#A6A098" fontSize="10" textAnchor="middle">Tailwind · Motion</text>
            <text x="361" y="166" fill="#FFB547" fontSize="9" fontFamily="monospace" textAnchor="middle">CDN Edge Cached</text>

            <rect x="446" y="84" width="134" height="114" rx="2" fill="#232323" stroke="#F2EEE6" strokeOpacity="0.16" />
            <text x="513" y="114" fill="#F2EEE6" fontSize="12" fontWeight="600" textAnchor="middle">Route Handlers</text>
            <text x="513" y="134" fill="#A6A098" fontSize="10" textAnchor="middle">POST /api/estimate</text>
            <text x="513" y="150" fill="#A6A098" fontSize="10" textAnchor="middle">CRUD /api/scenarios</text>
            <text x="513" y="166" fill="#FF8A65" fontSize="9" fontFamily="monospace" textAnchor="middle">Stateless Serverless</text>

            {/* Arrow 2 */}
            <line x1="602" y1="130" x2="668" y2="130" stroke="#FFB547" strokeWidth="2" />
            <polygon points="668,125 678,130 668,135" fill="#FFB547" />
            <text x="638" y="118" fill="#A6A098" fontSize="9" fontFamily="monospace" textAnchor="middle">SQL/HTTP</text>

            {/* Neon DB */}
            <rect x="678" y="80" width="214" height="100" rx="3" fill="#1C1C1C" stroke="#FFB547" strokeOpacity="0.5" />
            <text x="785" y="110" fill="#FFB547" fontSize="10" fontFamily="monospace" textAnchor="middle">NEON (DBAS / PAAS FREE)</text>
            <text x="785" y="134" fill="#F2EEE6" fontSize="14" fontWeight="600" textAnchor="middle">PostgreSQL</text>
            <text x="785" y="154" fill="#A6A098" fontSize="11" textAnchor="middle">Drizzle ORM · Serverless Driver</text>
          </svg>
        </div>
      </section>

      {/* Deployment Layers & 800-user scaling */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="cw-panel rounded-sm p-6">
          <h2 className="font-display text-lg font-semibold">
            Service Model per Layer & Zero-Cost Proof
          </h2>
          <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#A6A098]">
            <div className="border-l-2 border-[#FF5722] pl-3">
              <p className="font-semibold text-[#F2EEE6]">Frontend & Backend — Vercel Hobby (PaaS)</p>
              <p className="mt-0.5">
                Zero server maintenance, automatic HTTPS, global CDN, and Git-triggered CI/CD.
                Free tier includes 100 GB bandwidth and serverless invocations with no credit card.
              </p>
            </div>
            <div className="border-l-2 border-[#FFB547] pl-3">
              <p className="font-semibold text-[#F2EEE6]">Database — Neon PostgreSQL Free Tier (Managed PaaS/DBaaS)</p>
              <p className="mt-0.5">
                HTTP-based serverless driver avoids connection-pool exhaustion during spikes.
                Free tier provides 0.5 GB persistent Postgres storage with scale-to-zero and no card.
              </p>
            </div>
            <div className="border-l-2 border-[#F2EEE6]/35 pl-3">
              <p className="font-semibold text-[#F2EEE6]">Source Control — Public GitHub (SaaS)</p>
              <p className="mt-0.5">
                Hosts repository, commit provenance for <code className="font-mono">/health</code>,
                and triggers automated Vercel production builds.
              </p>
            </div>
          </div>
        </section>

        <section className="cw-panel rounded-sm p-6">
          <h2 className="font-display text-lg font-semibold">
            How CloudWise Handles 800 Simultaneous Users
          </h2>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A6A098]">
            <li>
              <strong className="text-[#F2EEE6]">1. Static Edge Delivery:</strong> Landing page,
              JavaScript bundles, and charts are served globally from Vercel Edge CDN rather than
              origin compute.
            </li>
            <li>
              <strong className="text-[#F2EEE6]">2. Client-Side Instant Preview:</strong> Slider
              scrubbing in the Elasticity Lab executes pure TypeScript calculations locally in the
              browser with zero backend bottlenecks.
            </li>
            <li>
              <strong className="text-[#F2EEE6]">3. Stateless Serverless Scaling:</strong>{" "}
              <code className="font-mono">/api/estimate</code> holds zero in-memory session state,
              allowing Vercel to spin up parallel instances immediately during bursts.
            </li>
            <li>
              <strong className="text-[#F2EEE6]">4. HTTP-Pooled Neon Driver:</strong> Using{" "}
              <code className="font-mono">@neondatabase/serverless</code> over HTTPS prevents classic
              TCP max-connection exhaustion when hundreds of requests read shared scenarios at once.
            </li>
          </ul>
        </section>
      </div>

      {/* REST API Table */}
      <section className="cw-panel mt-6 overflow-hidden rounded-sm">
        <div className="border-b border-[#F2EEE6]/09 px-6 py-4">
          <h2 className="font-display text-lg font-semibold">REST API Endpoint Reference</h2>
        </div>
        <div className="divide-y divide-[#F2EEE6]/07">
          {API_ENDPOINTS.map((ep) => (
            <div key={`${ep.method}-${ep.path}`} className="flex flex-col gap-2 px-6 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <Badge
                tone={
                  ep.method === "GET"
                    ? "amber"
                    : ep.method === "DELETE"
                    ? "danger"
                    : "orange"
                }
                className="w-16 justify-center"
              >
                {ep.method}
              </Badge>
              <code className="min-w-[240px] font-mono text-xs text-[#F2EEE6]">{ep.path}</code>
              <p className="text-xs text-[#A6A098]">{ep.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
