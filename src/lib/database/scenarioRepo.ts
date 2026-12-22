import crypto from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { ensureScenariosTable, getDb, isDatabaseConfigured } from "@/lib/database/client";
import { scenarios, type ScenarioRow } from "@/lib/database/schema";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";
import type { ElasticityOptions } from "@/lib/elasticity/simulator";
import type { SavedScenarioRecord, WorkloadInput } from "@/types/cloudwise";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Neon PostgreSQL is not configured. Set DATABASE_URL in your environment variables to save and retrieve persistent scenarios."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

function mapRow(row: ScenarioRow): SavedScenarioRecord {
  return {
    id: row.id,
    name: row.name,
    workload: row.workload,
    recommendation: row.recommendation,
    costComparison: row.costComparison,
    elasticity: row.elasticity,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : String(row.updatedAt),
  };
}

function generateScenarioId(): string {
  return crypto.randomBytes(6).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 10).toLowerCase();
}

export async function listScenarios(): Promise<{
  configured: boolean;
  items: SavedScenarioRecord[];
}> {
  if (!isDatabaseConfigured()) {
    return { configured: false, items: [] };
  }
  await ensureScenariosTable();
  const db = getDb();
  const rows = await db.select().from(scenarios).orderBy(desc(scenarios.createdAt));
  return { configured: true, items: rows.map(mapRow) };
}

export async function getScenarioById(id: string): Promise<SavedScenarioRecord | null> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  await ensureScenariosTable();
  const db = getDb();
  const rows = await db.select().from(scenarios).where(eq(scenarios.id, id)).limit(1);
  if (rows.length === 0) return null;
  return mapRow(rows[0]);
}

export async function createScenarioRecord(
  name: string,
  workload: WorkloadInput,
  simulationOptions?: ElasticityOptions
): Promise<SavedScenarioRecord> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  await ensureScenariosTable();
  const db = getDb();

  const estimate = buildFullEstimate(workload, simulationOptions);
  const id = generateScenarioId();
  const now = new Date();

  const [inserted] = await db
    .insert(scenarios)
    .values({
      id,
      name: name.trim(),
      workload: estimate.workload,
      hourlyRps: estimate.workload.hourlyRps,
      recommendation: estimate.recommendation,
      costComparison: estimate.costComparison,
      elasticity: estimate.elasticity,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return mapRow(inserted);
}

export async function updateScenarioRecord(
  id: string,
  patch: {
    name?: string;
    workload?: WorkloadInput;
    simulationOptions?: ElasticityOptions;
  }
): Promise<SavedScenarioRecord | null> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  await ensureScenariosTable();
  const db = getDb();

  const existing = await getScenarioById(id);
  if (!existing) return null;

  const nextWorkload = patch.workload ?? existing.workload;
  const estimate = buildFullEstimate(nextWorkload, patch.simulationOptions);

  const [updated] = await db
    .update(scenarios)
    .set({
      name: (patch.name ?? existing.name).trim(),
      workload: estimate.workload,
      hourlyRps: estimate.workload.hourlyRps,
      recommendation: estimate.recommendation,
      costComparison: estimate.costComparison,
      elasticity: estimate.elasticity,
      updatedAt: new Date(),
    })
    .where(eq(scenarios.id, id))
    .returning();

  return updated ? mapRow(updated) : null;
}

export async function deleteScenarioRecord(id: string): Promise<boolean> {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  await ensureScenariosTable();
  const db = getDb();
  const deleted = await db.delete(scenarios).where(eq(scenarios.id, id)).returning({ id: scenarios.id });
  return deleted.length > 0;
}
