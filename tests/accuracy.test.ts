import { describe, expect, it } from "vitest";
import v from "@/data/validation.json";
import { rowsOfTen, splicedCounts, tallies } from "@/lib/accuracy";

describe("accuracy tallies", () => {
  it("draws exactly the stored held-out counts", () => {
    const { truth, detections } = tallies(v.test);
    expect(truth.length).toBe(v.test.transitions);
    expect(truth.filter((m) => m === "found").length).toBe(v.test.tp);
    expect(truth.filter((m) => m === "missed").length).toBe(v.test.fn);
    expect(detections.filter((m) => m === "false").length).toBe(v.test.fp);
    // the drawn shares equal the printed percentages
    expect((v.test.tp / truth.length).toFixed(3)).toBe(v.test.recall.toFixed(3));
    expect((v.test.tp / detections.length).toFixed(3)).toBe(v.test.precision.toFixed(3));
  });
  it("splits the spliced sequences to match the stored shares", () => {
    const c = splicedCounts(v.spliced);
    expect(c.exact + c.offByOne + c.offByMore).toBe(v.spliced.trials);
    expect((c.exact / v.spliced.trials).toFixed(3)).toBe(v.spliced.exact.toFixed(3));
    expect(((c.exact + c.offByOne) / v.spliced.trials).toFixed(3)).toBe(v.spliced.within1.toFixed(3));
  });
  it("groups marks in tens", () => {
    expect(rowsOfTen(Array(59).fill(0)).map((r) => r.length)).toEqual([10, 10, 10, 10, 10, 9]);
  });
});
