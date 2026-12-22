import { NextResponse } from "next/server";
import { buildFullEstimate } from "@/lib/calculations/estimatePipeline";
import { estimateRequestSchema } from "@/lib/validation/workloadSchema";

export const dynamic = "force-dynamic";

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

  const parsed = estimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Workload validation failed.",
        code: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { simulationOptions, ...workload } = parsed.data;
  const result = buildFullEstimate(workload, simulationOptions);

  return NextResponse.json(result, { status: 200 });
}
