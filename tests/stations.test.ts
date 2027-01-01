import { describe, expect, it } from "vitest";
import { lastCheckDone, partFromQuery, stationForPath, STATIONS, PARTS } from "@/lib/stations";

describe("the room as the menu", () => {
  it("sends each test station to its part of the check", () => {
    expect(PARTS[partFromQuery("questions")!]).toBe("Three questions");
    expect(PARTS[partFromQuery("chair")!]).toBe("Chair stand");
    expect(PARTS[partFromQuery("balance")!]).toBe("Balance");
    expect(PARTS[partFromQuery("walk")!]).toBe("Walking test");
    expect(partFromQuery("fridge")).toBeNull();
    expect(partFromQuery("nonsense")).toBeNull();
    expect(partFromQuery(null)).toBeNull();
  });
  it("marks only the parts the last saved check covered", () => {
    const d = lastCheckDone([{ answers: { fell: true, unsteady: null, worry: false }, chairStands: 0, balance: [null, null, null, null], tug: null }]);
    expect(d).toEqual({ questions: true, chair: true, balance: false, walk: false, fridge: true });
  });
  it("shows nothing done with no saved check or an unreadable one", () => {
    expect(lastCheckDone([])).toEqual({});
    expect(lastCheckDone("x")).toEqual({});
    expect(lastCheckDone([null])).toEqual({});
  });
  it("finds the station for each page", () => {
    expect(stationForPath("/plan")?.id).toBe("fridge");
    expect(stationForPath("/steadyhome/history/")?.id).toBe("progress");
    expect(stationForPath("/")).toBeNull();
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
  });
});
