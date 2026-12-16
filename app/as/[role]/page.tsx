import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Doors } from "@/components/doors";
import { Home } from "@/components/home";
import { CRAFTS, LC } from "@/lib/data";

type P = { params: Promise<{ role: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => CRAFTS.map((c) => ({ role: c.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = LC[(await params).role];
  return c ? { title: `What 2027 means for you as ${c.as}`, description: c.intro } : {};
}

export default async function Page({ params }: P) {
  const { role } = await params;
  if (!LC[role]) notFound();
  return <><Home craft={role} /><Doors /></>;
}
