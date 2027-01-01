import type { Metadata } from "next";
import { Scene } from "@/components/Scene";
import Checklist from "./Checklist";
export const metadata: Metadata = { title: "12-question checklist · SteadyHome" };
export default function Page() { return <Scene id="checklist" width="max-w-4xl"><Checklist /></Scene>; }
