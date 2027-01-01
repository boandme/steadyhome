import { describe, expect, it } from "vitest";
import { routeState, routeWords } from "@/lib/route";

describe("route through the house", () => {
  it("marks earlier parts done, the current one here and later ones ahead", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => routeState(i, 2))).toEqual(["done", "done", "here", "ahead", "ahead", "ahead"]);
  });
  it("says where you are in words, not by colour alone", () => {
    expect(routeWords("Chair stand", "here")).toBe("Chair stand (you are here)");
    expect(routeWords("Three questions", "done")).toBe("Three questions (done)");
    expect(routeWords("Balance", "ahead")).toBe("Balance");
  });
});
