import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Doors } from "@/components/doors";
import { Home } from "@/components/home";
import { INDUSTRIES, LI } from "@/lib/data";

type P = { params: Promise<{ industry: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.map((l) => ({ industry: l.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = LI[(await params).industry];
  return l ? { title: `What 2027 means for ${l.short}`, description: l.intro } : {};
}

export default async function Page({ params }: P) {
  const { industry } = await params;
  if (!LI[industry]) notFound();
  return <><Home ind={industry} /><Doors /></>;
}
