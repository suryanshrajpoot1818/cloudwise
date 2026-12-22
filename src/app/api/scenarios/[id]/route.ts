import { NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioRecord,
  getScenarioById,
  updateScenarioRecord,
} from "@/lib/database/scenarioRepo";
import { updateScenarioSchema } from "@/lib/validation/workloadSchema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{4,40}$/.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID.", code: "INVALID_ID" }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found.", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error(`GET /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { error: "Failed to retrieve scenario.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{4,40}$/.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID.", code: "INVALID_ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const parsed = updateScenarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Update validation failed.",
        code: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const updated = await updateScenarioRecord(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Scenario not found.", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ scenario: updated }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error(`PATCH /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { error: "Failed to update scenario.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{4,40}$/.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID.", code: "INVALID_ID" }, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioRecord(id);
    if (!deleted) {
      return NextResponse.json({ error: "Scenario not found.", code: "NOT_FOUND" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error(`DELETE /api/scenarios/${id} failed:`, err);
    return NextResponse.json(
      { error: "Failed to delete scenario.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
