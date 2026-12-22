import { NextResponse } from "next/server";
import {
  createScenarioRecord,
  DatabaseNotConfiguredError,
  listScenarios,
} from "@/lib/database/scenarioRepo";
import { saveScenarioSchema } from "@/lib/validation/workloadSchema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listScenarios();
    return NextResponse.json(
      {
        configured: result.configured,
        count: result.items.length,
        scenarios: result.items,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      {
        error: "Failed to load scenarios from database.",
        code: "DB_ERROR",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Scenario validation failed.",
        code: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const created = await createScenarioRecord(
      parsed.data.name,
      parsed.data.workload,
      parsed.data.simulationOptions
    );
    return NextResponse.json(
      {
        scenario: created,
        sharePath: `/scenario/${created.id}`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to Neon PostgreSQL.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
