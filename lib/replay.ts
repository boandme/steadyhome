/** Helpers for the sensor replay: which labelled activity the playhead is in, and which posture to draw. */
export type Label = { act: number; start: number; end: number };
export const ACT_NAMES: Record<number, string> = { 4: "Sitting", 5: "Standing", 7: "Stand-to-sit", 8: "Sit-to-stand" };

/** The dataset label covering sample i, or null between labels (the dataset leaves short unlabelled gaps). */
export function labelAt(labels: Label[], i: number): Label | null {
  return labels.find((l) => i >= l.start && i <= l.end) ?? null;
}

/** Posture to draw: sitting for sitting and for sitting down; standing otherwise (also before the first label). */
export function poseFor(l: Label | null, previous: "sit" | "stand" = "stand"): "sit" | "stand" {
  if (!l) return previous;
  return l.act === 4 || l.act === 7 ? "sit" : l.act === 5 || l.act === 8 ? "stand" : previous;
}

/** A real transition (the yellow bands): stand-to-sit or sit-to-stand. */
export const isTransition = (l: Label | null) => !!l && (l.act === 7 || l.act === 8);
