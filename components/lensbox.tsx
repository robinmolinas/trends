"use client";
import Link from "next/link";
import { useLens } from "@/lib/lens";
import { RowCard } from "./brief";

/* On a trend page: what this trend means for the reader's saved lens. */
export function LensBox({ slug }: { slug: string }) {
  const [i, c] = useLens();
  const parts = ([[i, true], [c, false]] as const).filter(([L]) => L);
  if (!parts.length) {
    return <section className="lensbox"><p className="lead-sub">Want to know what this means for your industry or role? <Link href="/">Pick your lens</Link>.</p></section>;
  }
  return (
    <section className="lensbox" aria-label="What it means for you">
      {parts.map(([L, ind]) => {
        if (!L) return null;
        const who = ind ? L.short : "your work as " + L.as, card = L.cards.find((x) => x.trend === slug), less = L.less.find((x) => x.trend === slug);
        if (card) return <div key={L.id}><h2>What it means for {who}</h2><RowCard c={card} L={L} ind={ind} open plain /></div>;
        if (less) return <div key={L.id}><h2>For {who}, smaller than the chart suggests</h2><p className="lead-sub">{less.why}</p></div>;
        return <div key={L.id}><h2>For {who}</h2><p className="lead-sub">Not one of the trends we picked out for {who}. <Link href="/">See your brief</Link>.</p></div>;
      })}
    </section>
  );
}
