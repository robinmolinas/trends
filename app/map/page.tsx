import type { Metadata } from "next";
import { MapView } from "@/components/map";

export const metadata: Metadata = { title: "The map", description: "Every trend's place in 2026 joined to its place in 2027, and which trends share the same reports." };

export default function Page() {
  return <MapView view="rank" />;
}
