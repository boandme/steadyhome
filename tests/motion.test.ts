import { afterEach, describe, expect, it } from "vitest";
import { requestMotion } from "@/lib/motion";

const g = globalThis as unknown as { window?: unknown };
afterEach(() => { delete g.window; });

describe("requestMotion", () => {
  it("is unavailable without the motion API", async () => {
    g.window = {};
    expect(await requestMotion()).toBe("unavailable");
  });
  it("is granted where no permission request is needed", async () => {
    g.window = { DeviceMotionEvent: {} };
    expect(await requestMotion()).toBe("granted");
  });
  it("passes on a refusal, so the page can say how to allow it", async () => {
    g.window = { DeviceMotionEvent: { requestPermission: async () => "denied" } };
    expect(await requestMotion()).toBe("denied");
  });
  it("treats an unanswered or failed request as unavailable, not refused", async () => {
    g.window = { DeviceMotionEvent: { requestPermission: async () => "prompt" } };
    expect(await requestMotion()).toBe("unavailable");
    g.window = { DeviceMotionEvent: { requestPermission: async () => { throw new Error("no gesture"); } } };
    expect(await requestMotion()).toBe("unavailable");
  });
  it("is granted when the person allows it", async () => {
    g.window = { DeviceMotionEvent: { requestPermission: async () => "granted" } };
    expect(await requestMotion()).toBe("granted");
  });
});
