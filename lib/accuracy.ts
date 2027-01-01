/** Unit counts for the drawn accuracy tallies, taken from the stored validation results. */
export type Mark = "found" | "missed" | "real" | "false";

/** Left tally: every real transition in the held-out recordings, found ones first. Right: every detection, real ones first. */
export function tallies(t: { tp: number; fn: number; fp: number }) {
  const truth: Mark[] = [...Array(t.tp).fill("found"), ...Array(t.fn).fill("missed")];
  const detections: Mark[] = [...Array(t.tp).fill("real"), ...Array(t.fp).fill("false")];
  return { truth, detections };
}

/** Spliced sequences split into exact, off by one, off by more, from the stored shares (rounded to whole sequences). */
export function splicedCounts(s: { trials: number; exact: number; within1: number }) {
  const exact = Math.round(s.exact * s.trials);
  const within1 = Math.round(s.within1 * s.trials);
  return { exact, offByOne: within1 - exact, offByMore: s.trials - within1 };
}

/** Rows of ten, the way a tally is counted. */
export function rowsOfTen<T>(xs: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += 10) out.push(xs.slice(i, i + 10));
  return out;
}
