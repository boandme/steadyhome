import { STATIONS, type StationId } from "@/lib/stations";

/*
  Each page beyond the room is one object in it, and looks like that object: the week plan is a note on the
  fridge door, progress is the wall calendar, the checklist sits on a clipboard, the accuracy report is the framed
  chart, the sensor replay is the phone on the counter. A strip of the wall shows the object itself.
*/
const INK = "#12181b";
function Drawing({ id }: { id: StationId }) {
  const common = { role: "img" as const, className: "h-24 w-auto shrink-0 sm:h-28" };
  switch (id) {
    case "fridge": return (
      <svg viewBox="0 0 120 140" {...common} aria-label="The fridge door">
        <rect x="20" y="4" width="80" height="132" rx="6" fill="#e6e9e8" stroke={INK} strokeWidth="3" />
        <line x1="20" y1="52" x2="100" y2="52" stroke={INK} strokeWidth="3" /><rect x="26" y="66" width="5" height="40" fill={INK} />
        <rect x="42" y="64" width="46" height="56" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="65" cy="64" r="4" fill="#f2c230" stroke={INK} />
      </svg>);
    case "progress": return (
      <svg viewBox="0 0 120 140" {...common} aria-label="The wall calendar">
        <rect x="14" y="20" width="92" height="96" fill="#fff" stroke={INK} strokeWidth="3" /><rect x="14" y="20" width="92" height="22" fill="#0a3a3f" stroke={INK} strokeWidth="3" />
        {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={24 + c * 20} y={52 + r * 20} width="12" height="10" fill={r === 1 && c === 2 ? "#f2c230" : "#c9cfcf"} />))}
      </svg>);
    case "checklist": return (
      <svg viewBox="0 0 120 140" {...common} aria-label="The clipboard">
        <rect x="22" y="14" width="76" height="116" fill="#8a5a35" stroke={INK} strokeWidth="3" /><rect x="30" y="28" width="60" height="94" fill="#fff" />
        <rect x="46" y="8" width="28" height="14" fill={INK} />{[44, 60, 76, 92, 108].map((y) => <line key={y} x1="38" x2="82" y1={y} y2={y} stroke={INK} strokeWidth="3" />)}
      </svg>);
    case "accuracy": return (
      <svg viewBox="0 0 140 120" {...common} aria-label="The framed chart">
        <rect x="8" y="10" width="124" height="96" fill="#fff" stroke={INK} strokeWidth="6" />
        <polyline points="22,88 46,70 68,76 92,48 116,34" fill="none" stroke="#0e4a50" strokeWidth="5" /><line x1="20" x2="120" y1="94" y2="94" stroke={INK} strokeWidth="2" />
      </svg>);
    case "sensor": return (
      <svg viewBox="0 0 140 120" {...common} aria-label="The phone on the counter">
        <rect x="0" y="92" width="140" height="14" fill="#f7f3ea" stroke={INK} strokeWidth="3" /><rect x="52" y="30" width="36" height="62" rx="6" fill={INK} /><rect x="57" y="37" width="26" height="46" fill="#7fb7bd" />
      </svg>);
    default: return (
      <svg viewBox="0 0 120 140" {...common} aria-label="The door">
        <rect x="26" y="8" width="68" height="128" fill="#d7b98f" stroke={INK} strokeWidth="3" /><circle cx="84" cy="76" r="5" fill={INK} />
      </svg>);
  }
}

/** The frame the page's content sits in: the object's own surface around a white sheet. */
const FRAMES: Partial<Record<StationId, string>> = {
  fridge: "rounded-[14px] border-[3px] border-ink bg-[#e6e9e8] p-1.5 sm:p-8 sm:pl-16 relative",
  progress: "border-[3px] border-ink bg-sheet border-t-[28px] border-t-wall-dark relative",
  checklist: "border-[10px] sm:border-[14px] border-[#8a5a35] bg-sheet outline outline-[3px] outline-ink relative",
  accuracy: "border-[10px] border-ink bg-sheet",
  sensor: "border-[3px] border-ink bg-[#d9d2c3] p-3 sm:p-6 border-t-[18px] border-t-[#f7f3ea]",
};

export function Scene({ id, children, width = "max-w-5xl" }: { id: StationId | "door"; children: React.ReactNode; width?: string }) {
  const s = STATIONS.find((x) => x.id === id);
  const frame = id === "door" ? "border-[3px] border-ink bg-sheet" : FRAMES[id as StationId] ?? "border-[3px] border-ink bg-sheet";
  return (
    <div className="pb-12">
      <div className="bg-wall text-white print:hidden">
        <div className={`mx-auto flex ${width} items-end gap-4 px-4 pt-4`}>
          <Drawing id={id as StationId} />
          <p className="pb-3 text-[18px]"><span className="sr-only">You are at: </span><span aria-hidden="true">You are at </span><span className="tape inline-block px-2 text-xl font-bold">{s ? `${s.object}: ${s.name}` : "The door"}</span></p>
        </div>
      </div>
      <div className={`mx-auto ${width} px-2 pt-6 sm:px-4 print:p-0`}>
        <div className={`${frame} print:border-0 print:bg-white print:p-0 print:outline-0`}>
          {id === "fridge" && <span aria-hidden="true" className="absolute top-10 left-5 hidden h-48 w-3 bg-ink sm:block print:hidden" />}
          {id === "progress" && <span aria-hidden="true" className="absolute -top-[17px] inset-x-6 flex justify-between sm:inset-x-10 print:hidden">{Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-[36px] w-[12px] rounded-full border-[3px] border-ink bg-sheet ${i % 2 ? "hidden sm:block" : ""}`} />)}</span>}
          {id === "checklist" && <span aria-hidden="true" className="absolute -top-6 left-1/2 h-7 w-28 -translate-x-1/2 bg-ink print:hidden" />}
          <div className={id === "fridge" || id === "sensor" ? "border-2 border-ink bg-sheet" : ""}>{children}</div>
        </div>
      </div>
    </div>
  );
}
