import { routeState, routeWords } from "@/lib/route";
/*
  Where you are in the house during the check: the six parts drawn as the objects they happen at, in order along a
  strip of floor with the yellow tape running under them. The current object stands on a yellow square, done ones carry a tick.
  It is a list in words for screen readers ("Chair stand, done"), and the words show under each object on wider screens.
*/
const INK = "#12181b";
const WALL = "#0a3a3f";
function Obj({ i }: { i: number }) {
  switch (i) {
    case 0: return (<g>{/* chair with the helper beside it */}
      <rect x="8" y="14" width="4" height="30" fill="#7a4a2a" /><rect x="8" y="30" width="18" height="4" fill="#7a4a2a" /><rect x="22" y="30" width="4" height="14" fill="#7a4a2a" />
      <circle cx="36" cy="12" r="5" fill="#f3c9a3" stroke={INK} strokeWidth="1.5" /><rect x="31" y="18" width="10" height="16" fill="#b04a00" /><rect x="32" y="34" width="3" height="10" fill={INK} /><rect x="37" y="34" width="3" height="10" fill={INK} />
    </g>);
    case 1: return (<g>{/* the door with its note */}
      <rect x="12" y="4" width="24" height="40" fill="#d7b98f" stroke={INK} strokeWidth="2" /><rect x="17" y="12" width="14" height="12" fill="#fff" stroke={INK} strokeWidth="1.5" />
      <text x="24" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>3?</text><circle cx="32" cy="30" r="1.8" fill={INK} />
    </g>);
    case 2: return (<g>{/* the chair */}
      <rect x="14" y="8" width="4" height="36" fill="#7a4a2a" /><rect x="14" y="28" width="20" height="4" fill="#7a4a2a" /><rect x="30" y="28" width="4" height="16" fill="#7a4a2a" />
    </g>);
    case 3: return (<g>{/* the counter, two feet in front of it */}
      <rect x="4" y="14" width="40" height="5" fill="#e6e0d2" stroke={INK} strokeWidth="1.5" /><rect x="6" y="19" width="36" height="18" fill="#d9d2c3" stroke={INK} strokeWidth="1.5" />
      <ellipse cx="17" cy="42" rx="5" ry="2.6" fill={INK} /><ellipse cx="31" cy="42" rx="5" ry="2.6" fill={INK} />
    </g>);
    case 4: return (<g>{/* the hallway: a walk out and back */}
      <path d="M8 30 H38 M32 24 L38 30 L32 36" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="6" y="6" width="36" height="12" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="3 3" />
    </g>);
    default: return (<g>{/* the fridge door with the sheet on it */}
      <rect x="12" y="2" width="24" height="42" rx="3" fill="#e6e9e8" stroke={INK} strokeWidth="2" /><line x1="12" y1="16" x2="36" y2="16" stroke={INK} strokeWidth="2" />
      <rect x="17" y="21" width="14" height="16" fill="#fff" stroke={INK} strokeWidth="1.2" /><circle cx="24" cy="21" r="2" fill="#f2c230" stroke={INK} />
    </g>);
  }
}

/** A station of the room drawn small on its strip of wall, for the list of parts in words. */
const MORE: Record<string, React.ReactNode> = {
  progress: (<g><rect x="8" y="8" width="32" height="32" fill="#fff" stroke={INK} strokeWidth="2" /><rect x="8" y="8" width="32" height="8" fill={INK} />
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={12 + c * 9} y={20 + r * 6.5} width="6" height="4" fill={r === 1 && c === 1 ? "#f2c230" : "#c9cfcf"} />))}</g>),
  sensor: (<g><rect x="2" y="36" width="44" height="6" fill="#f7f3ea" stroke={INK} strokeWidth="1.5" /><rect x="17" y="8" width="14" height="28" rx="2.5" fill={INK} /><rect x="19" y="11" width="10" height="21" fill="#7fb7bd" /></g>),
  accuracy: (<g><rect x="5" y="8" width="38" height="30" fill="#fff" stroke={INK} strokeWidth="3" /><polyline points="10,32 18,25 25,28 32,18 38,14" fill="none" stroke="#0e4a50" strokeWidth="2.5" /></g>),
  checklist: (<g><rect x="11" y="6" width="26" height="38" fill="#8a5a35" stroke={INK} strokeWidth="1.5" /><rect x="14" y="11" width="20" height="30" fill="#fff" /><rect x="19" y="3" width="10" height="6" fill={INK} />
    {[17, 23, 29, 35].map((y) => <line key={y} x1="17" x2="31" y1={y} y2={y} stroke={INK} strokeWidth="1.8" />)}</g>),
};
const PART_OF: Record<string, number> = { start: 0, questions: 1, chair: 2, balance: 3, walk: 4, fridge: 5 };
export function StationIcon({ id, className = "h-12 w-12" }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="0" y="0" width="48" height="48" fill={WALL} />
      {id in PART_OF ? <Obj i={PART_OF[id]} /> : MORE[id]}
      <rect x="0" y="45" width="48" height="3" fill="#f2c230" />
    </svg>
  );
}

export function Route({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="relative">
    {/* the strip of yellow floor tape that joins the stops */}
    <span aria-hidden="true" className="absolute left-[8%] right-[8%] top-[38px] h-1.5 bg-tape sm:top-[50px]" />
    <ol className="route relative grid w-full grid-cols-6 gap-1 sm:gap-2" aria-label="Parts of the check">
      {steps.map((s, i) => {
        const state = routeState(i, current);
        return (
          <li key={s} aria-current={state === "here" ? "step" : undefined} className="flex min-w-0 flex-col items-center">
            <span className={`relative flex justify-center border-2 bg-sheet ${state === "here" ? "border-ink" : state === "done" ? "border-ink" : "border-transparent"}`}>
              <svg viewBox="0 0 48 48" className={`h-11 w-11 sm:h-14 sm:w-14 ${state === "ahead" ? "opacity-55" : ""}`} aria-hidden="true">
                {state === "here" ? <rect x="0" y="0" width="48" height="48" fill="#f2c230" /> : <rect x="0" y="0" width="48" height="48" fill={WALL} />}
                <Obj i={i} />
                <rect x="0" y="45" width="48" height="3" fill="#f2c230" />
              </svg>
              {state === "done" && (
                <svg viewBox="0 0 20 20" className="absolute -top-2 -right-2 h-6 w-6" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M5.5 10.5l3 3 6-7" fill="none" stroke={INK} strokeWidth="2.5" /></svg>
              )}
            </span>
            <span aria-hidden="true" className={`mt-1 hidden text-center text-[15px] leading-tight md:block ${state === "here" ? "font-bold" : state === "ahead" ? "text-muted" : ""}`}>{s}</span>
            <span className="sr-only">{routeWords(s, state)}</span>
          </li>
        );
      })}
    </ol>
    </div>
  );
}
