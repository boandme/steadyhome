import { describe, expect, it } from "vitest";
import { isTransition, labelAt, poseFor } from "@/lib/replay";
import rec from "../public/data/hapt-user16.json";

const L = [{ act: 5, start: 0, end: 99 }, { act: 7, start: 100, end: 150 }, { act: 4, start: 160, end: 300 }, { act: 8, start: 301, end: 340 }];
describe("sensor replay pose", () => {
  it("finds the label under the playhead, and null in a gap", () => {
    expect(labelAt(L, 0)?.act).toBe(5);
    expect(labelAt(L, 120)?.act).toBe(7);
    expect(labelAt(L, 155)).toBeNull();
  });
  it("draws sitting while sitting down and seated, standing otherwise, and keeps the last pose in a gap", () => {
    expect(poseFor(labelAt(L, 10))).toBe("stand");
    expect(poseFor(labelAt(L, 120))).toBe("sit");
    expect(poseFor(labelAt(L, 155), "sit")).toBe("sit");
    expect(poseFor(labelAt(L, 320))).toBe("stand");
    expect(isTransition(labelAt(L, 320))).toBe(true);
    expect(isTransition(labelAt(L, 200))).toBe(false);
  });
  it("the stored recording has the two labelled transitions the page reports", () => {
    const t = (rec as { labels: { act: number }[] }).labels.filter((l) => l.act === 7 || l.act === 8);
    expect(t.length).toBe(2);
  });
});
