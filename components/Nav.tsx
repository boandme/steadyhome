"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/Logo";
import { StationIcon } from "@/components/Route";
import { STATIONS, stationForPath } from "@/lib/stations";

/** Inner pages: a strip of the room's wall with the way back to the room and where you are in the house. */
export function HouseBar() {
  const path = usePathname();
  const home = path === "/" || path === "";
  if (home) return null;
  const here = stationForPath(path);
  const check = /\/check\/?$/.test(path);
  return (
    <header className="no-print bg-wall text-white">
      <nav aria-label="Where you are" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
        <Link href="/" className="flex min-h-12 items-center gap-3 font-bold underline-offset-4 hover:underline"><Logo /><span>Back to the room</span></Link>
        {(check || !here) && <p className="text-[18px]"><span className="sr-only">You are at: </span><span aria-hidden="true">You are at </span><span className="tape inline-block px-2 font-bold">{check ? "The check" : "SteadyHome"}</span></p>}
      </nav>
    </header>
  );
}

/** Every part of the house in words, for anyone who prefers a list or uses a screen reader. */
export function AllParts({ heading = "All parts of the check", hideOnHome = false }: { heading?: string; hideOnHome?: boolean }) {
  const path = usePathname();
  if (hideOnHome && (path === "/" || path === "")) return null;
  return (
    <nav aria-label={heading} className="no-print">
      <h2 className="text-xl font-bold">{heading}</h2>
      <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {STATIONS.map((s) => (
          <li key={s.id} className="border-b-2 border-rule">
            <Link href={s.href} aria-current={path.replace(/\/$/, "") + "/" === s.href ? "page" : undefined} className="flex min-h-12 items-center gap-4 py-3 underline-offset-4 hover:underline">
              <StationIcon id={s.id} />
              <span className="flex min-w-0 flex-col"><span className="font-bold">{s.name}</span><span className="text-[17px] text-muted">{s.object} · {s.about}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
