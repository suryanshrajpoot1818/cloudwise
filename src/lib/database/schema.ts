import { jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type {
  CostModelEstimate,
  ElasticitySimulationResult,
  RecommendationResult,
  WorkloadInput,
} from "@/types/cloudwise";

export const scenarios = pgTable("scenarios", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  workload: jsonb("workload").$type<WorkloadInput>().notNull(),
  hourlyRps: jsonb("hourly_rps").$type<number[]>().notNull(),
  recommendation: jsonb("recommendation").$type<RecommendationResult>().notNull(),
  costComparison: jsonb("cost_comparison").$type<CostModelEstimate[]>().notNull(),
  elasticity: jsonb("elasticity").$type<ElasticitySimulationResult>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ScenarioRow = typeof scenarios.$inferSelect;
export type NewScenarioRow = typeof scenarios.$inferInsert;
