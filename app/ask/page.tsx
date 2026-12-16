import type { Metadata } from "next";
import { Doors } from "@/components/doors";
import { Home } from "@/components/home";

export const metadata: Metadata = { title: "Ask with your brief", description: "Paste a brief or ask a question and get an answer written from the 2027 trend reports, with every line sourced." };

export default function Page() {
  return <><Home tab="ask" /><Doors /></>;
}
