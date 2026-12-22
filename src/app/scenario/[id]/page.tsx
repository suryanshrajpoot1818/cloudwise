import { notFound } from "next/navigation";
import { getScenarioById, DatabaseNotConfiguredError } from "@/lib/database/scenarioRepo";
import { SharedScenarioView } from "@/components/scenarios/SharedScenarioView";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ScenarioByIdPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      notFound();
    }
    return <SharedScenarioView scenario={scenario} />;
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#101010] px-6 text-center text-[#F2EEE6]">
          <h1 className="font-display text-2xl font-semibold">Database Not Configured</h1>
          <p className="mt-2 max-w-md text-sm text-[#A6A098]">{err.message}</p>
          <Link
            href="/scenarios"
            className="mt-6 rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010]"
          >
            Back to Scenarios
          </Link>
        </div>
      );
    }
    notFound();
  }
}
