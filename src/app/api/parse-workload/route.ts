import { NextResponse } from "next/server";
import { parseWorkloadLocally } from "@/lib/recommendations/promptParser";
import { parseWorkloadPromptSchema, workloadInputSchema } from "@/lib/validation/workloadSchema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsedPrompt = parseWorkloadPromptSchema.safeParse(body);
  if (!parsedPrompt.success) {
    return NextResponse.json(
      {
        error: "Prompt validation failed.",
        details: parsedPrompt.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const prompt = parsedPrompt.data.prompt;
  const hfKey = process.env.HUGGINGFACE_API_KEY?.trim();

  if (hfKey) {
    try {
      const response = await fetch(
        "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            inputs: `Extract a JSON object with keys appName, description, users (integer), category (one of education, food-delivery, ecommerce, social, saas-tool, other), workloadType (one of web-app, off-the-shelf, compute-intensive, shared-consortium, burst-api), storageGB (number), dataTransferGB (number), requiresOsControl (boolean), mustStayOnCampus (boolean), hourlyRps (array of 24 non-negative integers). Return ONLY valid JSON.\n\nWorkload: ${prompt}`,
            parameters: { max_new_tokens: 400, temperature: 0.1, return_full_text: false },
          }),
          signal: AbortSignal.timeout(8000),
        }
      );

      if (response.ok) {
        const data = (await response.json()) as { generated_text?: string }[];
        const rawText = data?.[0]?.generated_text ?? "";
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const candidate = JSON.parse(jsonMatch[0]);
          const validated = workloadInputSchema.safeParse(candidate);
          if (validated.success) {
            return NextResponse.json({
              mode: "huggingface",
              parsed: validated.data,
              notice: "Parsed using Hugging Face Inference API.",
            });
          }
        }
      }
    } catch {
      // Fall through cleanly to local deterministic parser
    }
  }

  const fallback = parseWorkloadLocally(prompt);
  return NextResponse.json({
    mode: "local-parser",
    parsed: fallback,
    notice: hfKey
      ? "External AI model was unreachable; parsed with CloudWise's built-in rule-based extractor."
      : "No HUGGINGFACE_API_KEY configured — parsed with CloudWise's built-in deterministic NLP extractor.",
  });
}
