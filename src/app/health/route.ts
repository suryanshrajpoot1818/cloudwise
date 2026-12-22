import { execSync } from "node:child_process";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function resolveGitCommit(): string {
  const fromEnv =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.COMMIT_SHA;

  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }

  try {
    const output = execSync("git rev-parse HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 1500,
    })
      .toString()
      .trim();
    if (output) return output;
  } catch {
    // Git not available or repo not yet initialized — do not invent a hash.
  }

  return "unavailable";
}

export async function GET() {
  const rollNo = process.env.ROLL_NUMBER?.trim() || "UNCONFIGURED";
  const commit = resolveGitCommit();

  return NextResponse.json(
    {
      status: "ok",
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
