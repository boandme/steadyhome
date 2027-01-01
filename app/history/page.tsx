import type { Metadata } from "next";
import { Scene } from "@/components/Scene";
import History from "./History";
export const metadata: Metadata = { title: "My progress · SteadyHome" };
export default function Page() { return <Scene id="progress" width="max-w-4xl"><History /></Scene>; }
