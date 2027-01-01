// The room is the menu: each object in the drawing is one part of the check or one page.
export type StationId = "questions" | "chair" | "balance" | "walk" | "fridge" | "progress" | "sensor" | "accuracy" | "checklist";
export type Station = { id: StationId; object: string; name: string; href: string; part?: number; about: string };

export const STATIONS: Station[] = [
  { id: "questions", object: "Door note", name: "The three questions", href: "/check/?part=questions", part: 1, about: "Fallen, unsteady, worried: yes or no." },
  { id: "chair", object: "Chair", name: "30-second chair stand", href: "/check/?part=chair", part: 2, about: "Stand up and sit down as many times as you can in 30 seconds." },
  { id: "balance", object: "Counter", name: "4-stage balance test", href: "/check/?part=balance", part: 3, about: "Hold four foot positions for 10 seconds each." },
  { id: "walk", object: "Hallway", name: "Walking test (Timed Up and Go)", href: "/check/?part=walk", part: 4, about: "Stand, walk 10 feet, turn, walk back, sit. Optional." },
  { id: "fridge", object: "Fridge door", name: "Summary and week plan", href: "/plan/", about: "The first week of strength, balance and walking, matched to the result." },
  { id: "progress", object: "Calendar", name: "My progress", href: "/history/", about: "Every check saved on this device, and when to repeat it." },
  { id: "sensor", object: "Phone on the counter", name: "See the phone sensor", href: "/demo/", about: "How the phone counts stands and notices a step." },
  { id: "accuracy", object: "Chart on the wall", name: "How accurate is the phone", href: "/accuracy/", about: "Tested on volunteers it was never tuned on." },
  { id: "checklist", object: "Clipboard", name: "12-question checklist", href: "/checklist/", about: "CDC's Stay Independent checklist, on your own." },
];

/** The parts of the check, in order, as the check page names them; `part` in a station is an index into this. */
export const PARTS = ["Before you start", "Three questions", "Chair stand", "Balance", "Walking test", "Summary for the doctor"];

export const partFromQuery = (q: string | null): number | null => {
  const s = STATIONS.find((x) => x.id === q && x.part !== undefined);
  return s ? (s.part as number) : null;
};

type Saved = { answers?: Record<string, boolean | null>; chairStands?: number | null; balance?: (number | null)[]; tug?: number | null };

/** Which stations the latest saved check covered, so the room can mark them done. */
export function lastCheckDone(hist: unknown): Partial<Record<StationId, boolean>> {
  if (!Array.isArray(hist) || !hist.length) return {};
  const h = hist[hist.length - 1] as Saved;
  if (!h || typeof h !== "object") return {};
  return {
    questions: !!h.answers && Object.values(h.answers).some((v) => v !== null && v !== undefined),
    chair: h.chairStands !== null && h.chairStands !== undefined,
    balance: Array.isArray(h.balance) && h.balance.some((t) => t !== null && t !== undefined),
    walk: h.tug !== null && h.tug !== undefined,
    fridge: true,
  };
}

/** Which station a page belongs to, for "where you are in the house". */
export function stationForPath(path: string): Station | null {
  const p = path.replace(/\/$/, "") + "/";
  return STATIONS.find((s) => s.part === undefined && p.endsWith(s.href)) ?? null;
}
