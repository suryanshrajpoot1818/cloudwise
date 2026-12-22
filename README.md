# CLOUDWISE

> **Every workload has an optimal cloud.**

## 1. Project Overview
Cloud cost advisor and 24-hour elasticity simulator comparing five simulated deployment economics models.

## 2. Project & Author Details
- **Project Name:** CLOUDWISE (ABES Cloud Hackathon 2026 — Problem 2)
- **Author:** SURYANSH RAJPOOT
- **Roll Number:** `2500320101205` (configured via `ROLL_NUMBER` environment variable)
- **College Email:** `suryansh.25b01010610@abes.ac.in`
- **Tagline:** *"Every workload has an optimal cloud."*

## 3. System Parameters & ABES Cloud Rate Card
All prices are centralized in [`src/config/cloudRates.ts`](./src/config/cloudRates.ts) and are **fictional simulation rates** (not live AWS pricing).

| Resource | Specification | Simulated Rate | Capacity / Rule |
|---|---|---|---|
| **IaaS VM Small** | 2 vCPU · 4 GB RAM | ₹4 / hour | 100 RPS |
| **IaaS VM Medium** | 4 vCPU · 8 GB RAM | ₹8 / hour | 200 RPS |
| **IaaS VM Large** | 8 vCPU · 16 GB RAM | ₹16 / hour | 400 RPS |
| **Reserved IaaS** | Charged all 720 hrs/mo | 40% discount | Same capacity as On-Demand IaaS |
| **PaaS App Instance** | Managed runtime | ₹6 / hour | 150 RPS · 1-unit increments |
| **SaaS** | Per-seat license | ₹150 / user / month | Unlimited capacity |
| **On-Premise Server** | VM Large equivalent | ₹2,40,000 / 36 mo + ₹3,000/mo upkeep | 400 RPS / server |
| **Storage** | Persistent block/object | ₹2 / GB-month | Uniform across all models |
| **Data Transfer Out** | Egress bandwidth | ₹5 / GB | Uniform across all models |

**Mandatory Simulation Parameters:**
- Month length: `30 days = 720 hours`
- Target utilization: `70%` (`0.70`)
- Minimum instances: `1` at every hour
- Scale-up delay: `1 hour` (an instance added at hour `h` serves traffic starting at hour `h + 1`)
- Formula: `required_instances = max(1, ceil(RPS / (instance_capacity × 0.70)))`

## 4. Technical Architecture
See [`docs/architecture-diagram.svg`](./docs/architecture-diagram.svg) and the in-app `/about` page.

- **Frontend:** Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Recharts, Lucide React
- **Backend:** Next.js stateless Route Handlers (REST JSON APIs) validated with Zod
- **Database:** Neon PostgreSQL (serverless HTTP driver) + Drizzle ORM
- **PDF Reports:** Client-side `jspdf` + `jspdf-autotable`

## 5. Deployment Topology
- **Frontend + Backend:** Vercel (Hobby Free Tier)
- **Database:** Neon PostgreSQL (Free Tier)
- **Source Control:** Public GitHub repository connected to Vercel CI/CD

## 6. Service Model of Each Layer & Rationale
| Layer | Platform | Cloud Service Model | Why Selected |
|---|---|---|---|
| **UI & API Hosting** | Vercel | **PaaS** | Zero OS maintenance, automatic HTTPS, global Edge CDN, instant Git deploys |
| **Persistence** | Neon PostgreSQL | **Managed PaaS / DBaaS** | Serverless HTTP driver avoids TCP pool exhaustion, persistent storage across restarts |
| **Code & CI** | GitHub | **SaaS** | Free public hosting, commit provenance for `/health`, automated build triggers |

## 7. Proof of Zero-Cost Deployment
- **Vercel Hobby Plan:** ₹0/month — no credit card required; supports SSR, Route Handlers, CDN edge caching, and >7 days post-deadline uptime.
- **Neon Free Tier:** ₹0/month — no credit card required; includes 0.5 GB persistent PostgreSQL storage with automatic scale-to-zero.
- **Bonus D AI Parser:** Optional `HUGGINGFACE_API_KEY`; gracefully falls back to a built-in deterministic NLP parser when unconfigured.

## 8. How CloudWise Handles 800 Simultaneous Users
1. **Global Edge CDN Caching:** Static pages, JS bundles, CSS, and 3D visuals are served directly from Vercel Edge nodes rather than hitting origin compute.
2. **Client-Side Computation:** Interactive slider adjustments in the Elasticity Lab run pure TypeScript engines locally inside the user's browser with zero API bottleneck.
3. **Stateless Serverless APIs:** `/api/estimate` holds no in-memory session state, enabling horizontal parallel execution across Vercel lambda instances during traffic spikes.
4. **HTTP Serverless Postgres Driver:** `@neondatabase/serverless` executes queries over HTTPS rather than holding persistent TCP connections, eliminating connection-exhaustion failures at 800 concurrent users.

## 9. Local Setup Instructions
```bash
git clone <YOUR_GITHUB_REPO_URL>
cd cloudwise
npm install
cp .env.example .env.local
# Fill DATABASE_URL and ROLL_NUMBER in .env.local
npm run db:push    # Optional: table is also auto-created on first write
npm run dev
```

Useful verification commands:
```bash
npm run typecheck
npm test
npm run build
```

## 10. Environment Variables
| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | For saved scenarios | Neon PostgreSQL connection string (`postgresql://...sslmode=require`) |
| `ROLL_NUMBER` | Recommended | Reported by `GET /health` as `roll_no` |
| `HUGGINGFACE_API_KEY` | Optional | Enables Hugging Face inference for Bonus D plain-English parsing |
| `GIT_COMMIT_SHA` | Optional | Overrides Git commit hash if not provided by host (`VERCEL_GIT_COMMIT_SHA`) |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base URL for shareable scenario links |

## 11. REST API Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Returns `{ status: "ok", roll_no, problem: 2, commit }` (also aliased at `/api/health`) |
| `POST` | `/api/estimate` | Computes recommendation, 5 monthly cost models, 24h elasticity simulation, mixed IaaS, and break-even analysis |
| `GET` | `/api/scenarios` | Lists all saved scenarios from Neon PostgreSQL |
| `POST` | `/api/scenarios` | Validates, computes, and persists a scenario; returns unique shareable `/scenario/[id]` path |
| `GET` | `/api/scenarios/[id]` | Loads one saved scenario by unique ID |
| `PATCH` | `/api/scenarios/[id]` | Updates scenario name or workload and recomputes stored results |
| `DELETE` | `/api/scenarios/[id]` | Deletes a saved scenario permanently |
| `GET` | `/api/scenarios/compare?left=ID&right=ID` | Compares two distinct saved scenarios with efficiency insights |
| `POST` | `/api/parse-workload` | Bonus D: parses plain-English text into structured workload JSON |

## 12. Live Demo URL
https://cloudwise-blond.vercel.app

## 13. Backend `/health` URL
https://cloudwise-blond.vercel.app/health

## 14. GitHub Repository URL
https://github.com/suryanshrajpoot1818/cloudwise

## 15. AI Tools Used & Purpose
- **AI Coding Assistant (Antigravity / Gemini):** Assisted with architecture design, TypeScript calculation engine scaffolding, UI/3D component implementation, unit test authoring, and documentation drafting. All pricing rules, formulas, and database integration logic were reviewed against the ABES Cloud Hackathon 2026 Problem 2 specification.
