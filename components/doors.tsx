import Link from "next/link";
import type { CSSProperties } from "react";
import { NP, NS, TALLY, TRENDS } from "@/lib/data";
import { COL } from "@/lib/format";
import { layout } from "@/lib/layout";
import { Icon, Img } from "./ui";

const MINI = layout(400, 150, "2027", 0.92, true);

/* Three ways deeper, each with a small picture of what is behind it. */
export function Doors() {
  return (
    <section className="band" aria-labelledby="h-doors">
      <div className="wrap">
        <h2 id="h-doors" className="h-sec" data-reveal="">Go deeper</h2>
        <div className="doors">
          <Link className="tile door spot" href="/2027" data-reveal="" style={{ "--st": 0 } as CSSProperties}>
            <h3>The 2027 chart <Icon.arrow /></h3>
            <span className="strip">{TRENDS.slice(0, 5).map((t) => <Img key={t.slug} t={t} sizes="80px" />)}</span>
            <p>{TRENDS.length} trends from {NS} reports, ranked, with what rose and what fell since 2026.</p>
          </Link>
          <Link className="tile door spot" href="/2026" data-reveal="" style={{ "--st": 1 } as CSSProperties}>
            <h3>How 2026 went <Icon.arrow /></h3>
            <span className="mini-v" aria-hidden="true">{TALLY.map((x, k) => <span key={x.k} className={`v${k}`} style={{ flex: x.n }} />)}</span>
            <p>{NP} predictions from last year&apos;s reports, checked against what happened. The trends held up; the market calls did not.</p>
          </Link>
          <Link className="tile door spot" href="/map" data-reveal="" style={{ "--st": 2 } as CSSProperties}>
            <h3>The map <Icon.arrow /></h3>
            <svg className="mm" viewBox="0 0 400 150" aria-hidden="true">
              {TRENDS.map((t) => { const p = MINI[t.slug]; return <circle key={t.slug} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r.toFixed(1)} fill={COL[t.force]} stroke="var(--bg)" strokeWidth="1" />; })}
            </svg>
            <p>Every trend&apos;s line from its 2026 place to its 2027 place, and which trends share the same reports.</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
