import { NextResponse } from "next/server";
import { getScenarioById, DatabaseNotConfiguredError } from "@/lib/database/scenarioRepo";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const leftId = searchParams.get("left")?.trim() ?? "";
  const rightId = searchParams.get("right")?.trim() ?? "";

  if (!leftId || !rightId) {
    return NextResponse.json(
      { error: "Provide both ?left=ID and ?right=ID query parameters.", code: "MISSING_IDS" },
      { status: 400 }
    );
  }

  if (leftId === rightId) {
    return NextResponse.json(
      { error: "Select two distinct scenarios to compare.", code: "DUPLICATE_IDS" },
      { status: 400 }
    );
  }

  try {
    const [left, right] = await Promise.all([
      getScenarioById(leftId),
      getScenarioById(rightId),
    ]);

    if (!left || !right) {
      return NextResponse.json(
        { error: "One or both scenarios were not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    const leftEst = buildFullEstimate(left.workload);
    const rightEst = buildFullEstimate(right.workload);

    return NextResponse.json(
      {
        left,
        right,
        insights: {
          cheaperScenarioId:
            leftEst.cheapestModel.totalMonthlyCostINR <= rightEst.cheapestModel.totalMonthlyCostINR
              ? left.id
              : right.id,
          monthlyCostDifferenceINR: Math.abs(
            Math.round(
              leftEst.cheapestModel.totalMonthlyCostINR - rightEst.cheapestModel.totalMonthlyCostINR
            )
          ),
          betterElasticitySavingsId:
            leftEst.elasticity.summary.savingsPct >= rightEst.elasticity.summary.savingsPct
              ? left.id
              : right.id,
          fewerSlaBreachesId:
            leftEst.elasticity.summary.slaBreachCount <= rightEst.elasticity.summary.slaBreachCount
              ? left.id
              : right.id,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: err.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    console.error("GET /api/scenarios/compare failed:", err);
    return NextResponse.json(
      { error: "Failed to compare scenarios.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
