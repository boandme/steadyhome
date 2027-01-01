import type { Metadata } from "next";
import { Scene } from "@/components/Scene";
import Demo from "./Demo";
export const metadata: Metadata = { title: "See the sensor · SteadyHome" };
export default function Page() { return <Scene id="sensor" width="max-w-5xl"><Demo /></Scene>; }
