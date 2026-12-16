import type { Metadata } from "next";
import { MapView } from "@/components/map";

export const metadata: Metadata = { title: "The map: bubbles and links", description: "Every trend as a bubble sized by its share of the conversation, linked to the trends that share its reports." };

export default function Page() {
  return <MapView view="bub" />;
}
