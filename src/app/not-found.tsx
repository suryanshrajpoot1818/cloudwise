import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark, SectionEyebrow } from "@/components/ui/Primitives";

export default function NotFound() {
  return (
    <div className="cw-grid-bg flex min-h-screen flex-col items-center justify-center bg-[#101010] px-6 text-center text-[#F2EEE6]">
      <BrandMark className="mb-8" />
      <SectionEyebrow>Error 404 // Route Not Found</SectionEyebrow>
      <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight sm:text-6xl">
        Node unreachable.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A6A098]">
        The requested route or scenario ID does not exist in this CloudWise cluster. Check the link
        or return to the command overview.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-sm bg-[#FF5722] px-5 py-2.5 text-xs font-semibold text-[#101010] hover:bg-[#FF7043]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <Link
          href="/scenarios"
          className="rounded-sm border border-[#F2EEE6]/16 px-5 py-2.5 text-xs font-medium text-[#F2EEE6] hover:bg-[#1E1E1E]"
        >
          Browse Saved Scenarios
        </Link>
      </div>
    </div>
  );
}
