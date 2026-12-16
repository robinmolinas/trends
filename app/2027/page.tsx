import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { ChartGrid } from "@/components/chart";
import { Chip, Icon, Img } from "@/components/ui";
import { N_CONT, N_NEW, NEW_SHARE, NS, SHARES, SHIFTS, TRENDS } from "@/lib/data";
import { COL, FORCE, move, place26, q27 } from "@/lib/format";

export const metadata: Metadata = { title: "The 2027 chart", description: `${TRENDS.length} trends from ${NS} reports for 2027, ranked by how much of the conversation each one takes.` };

const share = (s: string) => SHARES.find((x) => x.force === s) || { a: 0, b: 0 };
function said(s: string, x: string) {
  const a = Math.round(share(s).a), b = Math.round(share(s).b);
  return <>{x} {a === b ? <>held at <b>{b}%</b></> : <>{b > a ? "rose" : "slipped"} from <b>{a}% to {b}%</b></>}</>;
}

export default function Page() {
  const nw = TRENDS.filter((t) => t.r26 == null)[0];
  const cl = TRENDS.filter((t) => (move(t) ?? 0) > 0).sort((a, b) => move(b)! - move(a)! || a.r27 - b.r27)[0];
  const fa = TRENDS.filter((t) => (move(t) ?? 0) < 0).sort((a, b) => move(a)! - move(b)!)[0];
  const hi: [typeof nw, string][] = [[nw, "the highest new entry"], [cl, `up from ${place26(cl.r26!)}, the biggest climb`], [fa, `down from ${place26(fa.r26!)}, the biggest fall`]];
  return (
    <>
      <section className="band first" aria-labelledby="h-chart">
        <div className="wrap">
          <div className="head" data-reveal="">
            <h1 id="h-chart">The 2027 chart</h1>
            <p>{TRENDS.length} trends from {NS} reports published between August and December 2026, ranked by how much of the conversation each one takes. <b>{N_CONT} carry on from 2026 and {N_NEW} are new.</b> An = sign marks a shared place.</p>
          </div>
          <ChartGrid />
        </div>
      </section>
      <section className="band" id="moves" aria-labelledby="h-moves">
        <div className="wrap">
          <div className="head" data-reveal="">
            <h2 id="h-moves">What rose and what fell</h2>
            <p>{said("tech", "AI's share of the conversation")}. {said("world", "The economy, politics and climate")}. {said("people", "Consumer topics")}.</p>
          </div>
          <h3>The biggest moves</h3>
          <div className="hi">
            {hi.map(([t, d], k) => (
              <Link key={t.slug} className="tile row" href={`/trends/${t.slug}`} data-reveal="" style={{ "--st": k } as CSSProperties}>
                <Img t={t} sizes="84px" />
                <span className="pos">{q27(t.r27)}</span>
                <span><span className="nm">{t.name}</span><span className="tags"><Chip t={t} /><span className="was">{d}</span></span></span>
              </Link>
            ))}
          </div>
          <p className="more"><Link className="btn" href="/map">See every trend&apos;s line on the map <Icon.arrow /></Link></p>
          <div className="two">
            <div>
              <h3>Where the conversation went</h3>
              <div className="shares" data-bars="">
                {SHARES.map((s) => (
                  <div key={s.force} className={`sh ${s.force}`}>
                    <span className="nm"><i className="dot" />{FORCE[s.force]}</span>
                    <div className="bars" role="img" aria-label={`${FORCE[s.force]}: ${s.a.toFixed(0)}% in 2026, ${s.b.toFixed(0)}% in 2027`}>
                      <div className="b"><i style={{ width: `${s.a * 1.6}%`, background: `color-mix(in oklab,${COL[s.force]} 38%,var(--bg))` }} /><span>2026</span><strong>{s.a.toFixed(0)}%</strong></div>
                      <div className="b"><i style={{ width: `${s.b * 1.6}%`, background: COL[s.force] }} /><span>2027</span><strong>{s.b.toFixed(0)}%</strong></div>
                    </div>
                  </div>
                ))}
                <p className="note flush">New trends take {NEW_SHARE.toFixed(0)}% of the 2027 conversation.</p>
              </div>
            </div>
            <div>
              <h3>Six shifts in a sentence each</h3>
              <div className="shifts">{SHIFTS.map(([h, b], k) => <div key={h} data-reveal="" style={{ "--st": k } as CSSProperties}><b>{h}</b>{b}</div>)}</div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
