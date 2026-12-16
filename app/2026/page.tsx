import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Count } from "@/components/count";
import { LeagueBand } from "@/components/league";
import { Img } from "@/components/ui";
import { BY, LESSONS, MONEY, NP, REPORT, SURPRISES, TALLY } from "@/lib/data";
import { GRADE, q26, q27, VLAB } from "@/lib/format";

export const metadata: Metadata = { title: "How the 2026 forecasts did", description: `${NP} predictions from the 2026 trend reports, checked against what happened by December 2026.` };

export default function Page() {
  const rows = [...REPORT].sort((a, b) => a.r26 - b.r26);
  const good = REPORT.filter((r) => r.verdict === "Hit" || r.verdict === "Mostly hit").length;
  return (
    <>
    <section className="band first" aria-labelledby="h-26">
      <div className="wrap">
        <div className="head" data-reveal="">
          <h1 id="h-26">How the 2026 forecasts did</h1>
          <p><b>{good} of the {REPORT.length} trends</b> in the 2026 atlas came true or mostly true, and none missed outright. The market calls did far worse: interest rates, inflation, tariffs, gold and the dollar all missed or went the other way.</p>
        </div>
        <div className="vbar" data-bars="" role="img" aria-label={`${TALLY.map((v) => `${v.n} ${VLAB[v.k]}`).join(", ")} out of ${NP} predictions`}>
          {TALLY.map((v, k) => <span key={v.k} className={`v${k}`} style={{ flex: v.n }} />)}
        </div>
        <ul className="vlab" aria-hidden="true">
          {TALLY.map((v, k) => <li key={v.k}><i className={`v${k}`} /><Count n={v.n} />{VLAB[v.k]}</li>)}
        </ul>
        <p className="sub vnote">{NP} specific predictions from the 2026 atlas, each checked against dated evidence up to 15 December 2026. Below, the 2026 chart in its original order, with each trend&apos;s score.</p>
        <div className="rch" aria-hidden="true"><span>2026</span><span /><span>Trend</span><span>They said</span><span>What happened</span><span>Score</span></div>
        <ol className="cards" aria-label="The 2026 chart and each trend's score">
          {rows.map((r) => {
            const t = BY[r.slug], g = GRADE[r.verdict] || ["g-mixed", r.verdict];
            const tl = Object.entries(r.counts).map(([k, n]) => `${n} ${(VLAB[k] || k).toLowerCase()}`).join(", ");
            return (
              <li key={r.slug}>
                <Link className="rc" href={`/trends/${r.slug}`}>
                  <span className="pos">{q26(r.r26)}</span>
                  <Img t={t} sizes="64px" />
                  <span><span className="nm">{t.name}</span><span className="sub">2027: {q27(t.r27)}</span></span>
                  <span><span className="lbl">They said</span><span className="tx">{r.said}</span></span>
                  <span><span className="lbl">What happened</span><span className="tx">{r.happened}</span></span>
                  <span><span className={`grade ${g[0]}`}>{g[1]}</span><span className="tally">{tl}</span></span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
    <LeagueBand />
    <section className="band" aria-label="Markets, surprises and lessons">
      <div className="wrap">
        <div className="two flush-top">
          <div data-reveal="" style={{ "--st": 0 } as CSSProperties}>
            <h3>The money calls missed</h3>
            <div className="tbl">
              <table>
                <thead><tr><th scope="col">Call</th><th scope="col">They said</th><th scope="col">What happened</th></tr></thead>
                <tbody>{MONEY.map((m) => <tr key={m.call}><td>{m.call}</td><td>{m.said}</td><td>{m.happened}</td></tr>)}</tbody>
              </table>
            </div>
          </div>
          <div data-reveal="" style={{ "--st": 1 } as CSSProperties}>
            <h3>What nobody predicted</h3>
            <ul className="plain surp">{SURPRISES.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
        <div className="lessons">
          <h3>Five lessons for reading the 2027 forecasts</h3>
          {LESSONS.map(([h, b], k) => <div key={h} data-reveal="" style={{ "--st": k } as CSSProperties}><b>{h}</b>{b}</div>)}
        </div>
      </div>
    </section>
    </>
  );
}
