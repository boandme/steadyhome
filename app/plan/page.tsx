import type { Metadata } from "next";
import { Scene } from "@/components/Scene";
import ActivityPlan from "./ActivityPlan";
export const metadata: Metadata = { title: "After the check: a week of activity · SteadyHome" };
export default function Page() { return <Scene id="fridge" width="max-w-6xl"><ActivityPlan /></Scene>; }
