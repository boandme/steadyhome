/** Where a part of the check stands on the route through the house: done, the one you are at, or still ahead. */
export type RouteState = "done" | "here" | "ahead";
export const routeState = (i: number, current: number): RouteState => (i < current ? "done" : i === current ? "here" : "ahead");
/** The words a screen reader hears for one stop, e.g. "Chair stand (you are here)". */
export const routeWords = (name: string, s: RouteState) => `${name}${s === "done" ? " (done)" : s === "here" ? " (you are here)" : ""}`;
