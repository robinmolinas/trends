"use client";
import { useState, type CSSProperties } from "react";
import { LEAGUE, type LeagueRep, type Verdict } from "@/lib/data";
import { VLAB } from "@/lib/format";
import { Icon } from "./ui";

const VC: Record<Verdict, string> = { Hit: "v0", Partial: "v1", Miss: "v2", Reversed: "v3", "Too early": "v4", Unverifiable: "v4" };
const VL: Record<Verdict, string> = { ...VLAB, Unverifiable: "No evidence" } as Record<Verdict, string>;
const ORDER: Verdict[] = ["Hit", "Partial", "Miss", "Reversed", "Too early", "Unverifiable"];
const sc = (n: number | null) => (n == null ? "–" : String(Math.round(n)));
const sg = (n: number | null) => (n == null ? "–" : (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(Math.round(n)));
type By = "score" | "adj";
const raw = (r: LeagueRep, by: By) => (by === "adj" ? r.rank_adj : r.rank);
const TIES: Record<By, Record<number, number>> = { score: {}, adj: {} };
for (const r of LEAGUE?.ranked ?? []) for (const b of ["score", "adj"] as By[]) { const n = raw(r, b); if (n != null) TIES[b][n] = (TIES[b][n] ?? 0) + 1; }
/* Tied places read "=5", as in a league table. */
const rk = (r: LeagueRep, by: By) => { const n = raw(r, by); return n == null ? "–" : (TIES[by][n] > 1 ? "=" : "") + n; };
const val = (r: LeagueRep, by: By) => (by === "adj" ? sg(r.adj) : sc(r.score));
const valLabel = (r: LeagueRep, by: By) => (by === "adj" ? `${sg(r.adj)} points against reports making calls this bold` : `Score ${sc(r.score)} out of 100`);

function Bar({ r }: { r: LeagueRep }) {
  const label = ORDER.filter((v) => r.counts[v]).map((v) => `${r.counts[v]} ${VL[v].toLowerCase()}`).join(", ");
  return (
    <span className="lbar" role="img" aria-label={label}>
      {ORDER.filter((v) => r.counts[v]).map((v) => <i key={v} className={VC[v]} style={{ flex: r.counts[v] }} />)}
    </span>
  );
}

const open = (id: string) => {
  const d = document.getElementById("lg-" + id) as HTMLDetailsElement | null;
  if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  d.querySelector("summary")?.focus({ preventScroll: true });
};

function Mini({ r, by }: { r: LeagueRep; by: By }) {
  return (
    <li>
      <button type="button" className="lmini" onClick={() => open(r.id)}>
        <span className="lr">{rk(r, by)}</span>
        <span className="lp"><b>{r.publisher}</b><small>{r.title}</small></span>
        <span className="ls" aria-label={valLabel(r, by)}>{val(r, by)}</span>
      </button>
    </li>
  );
}

function Row({ r, by }: { r: LeagueRep; by: By }) {
  return (
    <li>
      <details className="lrow" id={"lg-" + r.id}>
        <summary>
          <span className="lr">{rk(r, by)}</span>
          <span className="lp"><b>{r.publisher}</b><small>{r.title}</small></span>
          <span className="lm"><Bar r={r} /><small>{r.n} calls scored, {r.bold ? `${r.bold} bold` : "none bold"}{by === "adj" ? `, hit rate ${sc(r.score)}` : ""}</small></span>
          <span className="ls" aria-label={valLabel(r, by)}>{val(r, by)}</span>
          <span className="pl" aria-hidden="true"><Icon.plus /></span>
        </summary>
        <div className="lbody">
          {r.expect ? <p className="lx">{r.expect}</p> : null}
          <ol className="lcalls">
            {r.rows.map((x, i) => (
              <li key={i}>
                <span className={`vp ${VC[x.v]}`}>{VL[x.v]}</span>
                <div>
                  <p className="lq">{x.p}{x.bold ? <span className="bd">Bold call</span> : null}</p>
                  <p className="la">{x.a}</p>
                </div>
              </li>
            ))}
          </ol>
          {r.read ? <p className="lread">{r.read}</p> : null}
          {r.urls.length ? (
            <p className="lsrc">Evidence: {r.urls.slice(0, 6).map((u, i) => {
              let h = u; try { h = new URL(u).hostname.replace(/^www\./, ""); } catch { /* keep */ }
              return <span key={u}>{i ? ", " : ""}<a href={u} target="_blank" rel="noopener">{h}</a></span>;
            })}{r.urls.length > 6 ? ` and ${r.urls.length - 6} more` : ""}</p>
          ) : null}
        </div>
      </details>
    </li>
  );
}

/* Who called 2026 best: each report's own calls, graded. */
export function LeagueBand() {
  const [k, setK] = useState("all");
  const [by, setBy] = useState<By>("score");
  if (!LEAGUE || !LEAGUE.ranked.length) return null;
  const L = LEAGUE, R = by === "adj" ? [...L.ranked].sort((a, b) => (a.rank_adj ?? 0) - (b.rank_adj ?? 0)) : L.ranked;
  const top = R.slice(0, 5), bottom = R.slice(-5).reverse();
  const list = R.filter((r) => k === "all" || r.kind === k);
  const kinds = L.kinds;
  return (
    <section className="band" aria-labelledby="h-league">
      <div className="wrap">
        <div className="head" data-reveal="">
          <h2 id="h-league">Who called 2026 best</h2>
          <p>We took each report&apos;s own headline calls for 2026, up to six each, and checked them against what happened. <b>{R.length} reports made enough calls to rank.</b> A hit scores 100, a partial hit 50, a miss or the opposite 0. Bold calls are harder, so you can also rank them allowing for that.</p>
        </div>

        <div className="filters lby" role="group" aria-label="Rank by">
          <button className="fb" type="button" aria-pressed={by === "score"} onClick={() => setBy("score")}>Hit rate</button>
          <button className="fb" type="button" aria-pressed={by === "adj"} onClick={() => setBy("adj")}>Allowing for boldness</button>
          <span className="sub">{by === "score" ? "Share of its calls that came true." : "Points above or below the average report making calls this bold."}</span>
        </div>
        <div className="podium">
          <div data-reveal="" style={{ "--st": 0 } as CSSProperties}>
            <h3>Closest to what happened</h3>
            <ol className="plain">{top.map((r) => <Mini key={r.id} r={r} by={by} />)}</ol>
          </div>
          <div data-reveal="" style={{ "--st": 1 } as CSSProperties}>
            <h3>Furthest off</h3>
            <ol className="plain">{bottom.map((r) => <Mini key={r.id} r={r} by={by} />)}</ol>
          </div>
          <div className="lfacts" data-reveal="" style={{ "--st": 2 } as CSSProperties}>
            <h3>What separated them</h3>
            <p><b>Safe calls scored {sc(L.safe.score)}</b>, bold calls {sc(L.bold.score)}. Calling a change, a number or a date is harder than saying a visible trend will continue, so read a score next to how bold the report was.</p>
            <ul className="plain kbars" data-bars="">
              {kinds.map((x) => (
                <li key={x.k}><span>{x.label}</span><i style={{ width: `${x.score}%` }} /><b>{sc(x.score)}</b></li>
              ))}
            </ul>
          </div>
        </div>

        <h3 className="lh">Every ranked report</h3>
        <div className="filters lkinds" role="group" aria-label="Filter by kind of publisher">
          <button className="fb" type="button" aria-pressed={k === "all"} onClick={() => setK("all")}>All <small>{R.length}</small></button>
          {kinds.map((x) => <button key={x.k} className="fb" type="button" aria-pressed={k === x.k} onClick={() => setK(x.k)}>{x.label} <small>{x.reports}</small></button>)}
        </div>
        <div className="lhead" aria-hidden="true"><span>Rank</span><span>Report</span><span>Calls</span><span>{by === "adj" ? "vs par" : "Hit rate"}</span><span /></div>
        <ol className="plain league">{list.map((r) => <Row key={r.id} r={r} by={by} />)}</ol>
        {L.few.length || L.none.length ? (
          <details className="lnot">
            <summary>Not ranked: {L.few.length + L.none.length} reports</summary>
            {L.few.length ? <p><b>Too few calls about 2026 to rank:</b> {L.few.map((r) => r.publisher).join(", ")}.</p> : null}
            {L.none.length ? <p><b>No calls about 2026</b> (longer-range studies and books): {L.none.map((r) => r.publisher + (r.title ? `, ${r.title}` : "")).join("; ")}.</p> : null}
          </details>
        ) : null}
        <p className="note">Hits and misses are judged on dated evidence up to 15 December 2026, with the same rules for every publisher. Too-early calls and calls with no evidence are listed but not scored.</p>
      </div>
    </section>
  );
}
