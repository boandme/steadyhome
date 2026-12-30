import { detectAll } from "@/lib/detector";

/** Count transitions in an uploaded accelerometer trace: { fs, rows: [[x,y,z] in g, ...] }. */
export async function POST(req: Request) {
  let b: { fs?: number; rows?: unknown };
  try { b = (await req.json()) ?? {}; } catch { return Response.json({ error: "Send JSON: { fs, rows }" }, { status: 400 }); }
  const fs = Number(b.fs);
  if (!Number.isFinite(fs) || fs < 10 || fs > 400) return Response.json({ error: "fs must be between 10 and 400 Hz." }, { status: 400 });
  if (!Array.isArray(b.rows) || b.rows.length < fs * 2) return Response.json({ error: "Send at least 2 seconds of [x, y, z] rows in g." }, { status: 400 });
  if (b.rows.length > fs * 900) return Response.json({ error: "Up to 15 minutes per request." }, { status: 400 });
  // Only rows of three numbers: a short row ([x, y]) or a null would otherwise poison the filters for the rest of the trace.
  const rows = (b.rows as unknown[]).filter((r): r is number[] => Array.isArray(r) && r.length >= 3 && r.slice(0, 3).every((v) => typeof v === "number" && Number.isFinite(v))).map((r) => r.slice(0, 3));
  if (rows.length < fs * 2) return Response.json({ error: "Send at least 2 seconds of [x, y, z] rows in g (rows that are not three numbers are skipped)." }, { status: 400 });
  const events = detectAll(rows, fs);
  return Response.json({ samples: rows.length, skipped: b.rows.length - rows.length, seconds: rows.length / fs, events, transitions: events.length, stands: Math.round(events.length / 2) });
}
