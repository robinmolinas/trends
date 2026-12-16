import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Doors } from "@/components/doors";
import { Home } from "@/components/home";
import { CRAFTS, INDUSTRIES, LC, LI } from "@/lib/data";

type P = { params: Promise<{ industry: string; role: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.flatMap((i) => CRAFTS.map((c) => ({ industry: i.id, role: c.id })));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { industry, role } = await params, i = LI[industry], c = LC[role];
  return i && c ? { title: `What 2027 means for ${i.short}, as ${c.as}`, description: i.intro } : {};
}

export default async function Page({ params }: P) {
  const { industry, role } = await params;
  if (!LI[industry] || !LC[role]) notFound();
  return <><Home ind={industry} craft={role} /><Doors /></>;
}
