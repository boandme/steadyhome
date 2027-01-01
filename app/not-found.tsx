import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/Scene";

export const metadata: Metadata = { title: "Page not found · SteadyHome" };

export default function NotFound() {
  return (
    <Scene id="door" width="max-w-3xl"><div className="px-4 py-10 sm:px-8">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-lg text-muted">There is no page at this address. It may have been mistyped, or the link may be from an older version of the site. Saved checks are not affected: they stay on this device.</p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/check" className="btn btn-primary px-8 text-lg">Start the check</Link>
        <Link href="/" className="py-3 font-bold text-act underline hover:decoration-2">Go to the home page</Link>
      </div>
    </div></Scene>
  );
}
