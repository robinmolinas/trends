"use client";
import { useState } from "react";
import { LEAGUE_BY, NS, NS26, SOURCES26, SOURCES27 } from "@/lib/data";
import { ACCESS, fdate, httpsOnly } from "@/lib/format";
import { Icon } from "./ui";

/* Every report, by year, with a live search. */
export function SourcesList() {
  const [yr, setYr] = useState<"2027" | "2026">("2027");
  const [q, setQ] = useState("");
  const ql = q.trim().toLowerCase();
  const list = (yr === "2027" ? SOURCES27 : SOURCES26).filter((s) => !ql || ((s.publisher || "") + " " + s.title).toLowerCase().includes(ql));
  return (
    <>
      <div className="tools">
        <div className="filters flush" role="group" aria-label="Year">
          {([["2027", NS], ["2026", NS26]] as const).map(([y, n]) => (
            <button key={y} className="fb" type="button" aria-pressed={yr === y} onClick={() => setYr(y)}>{y} <small>{n}</small></button>
          ))}
        </div>
        <label className="search">
          <Icon.search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by publisher or title" aria-label="Search reports" />
        </label>
        <p className="vh" aria-live="polite">{list.length} reports shown</p>
      </div>
      {list.length ? (
        <ul className="srcs plain">
          {list.map((s) => {
            const u = httpsOnly(s.url);
            return (
              <li className="src" key={s.id}>
                <b>{s.publisher || "Unknown publisher"}</b>
                {u ? <a href={u} target="_blank" rel="noopener">{s.title}</a> : s.title}{" "}
                {yr === "2027" && s.access ? <span className={`acc ${s.access}`}>{ACCESS[s.access] || s.access}</span> : null}{" "}
                {yr === "2026" && LEAGUE_BY[s.id]?.rank != null && LEAGUE_BY[s.id].score != null ? <span className="acc lscore" title={`${LEAGUE_BY[s.id].n} of its calls for 2026 checked`}>2026 calls: {Math.round(LEAGUE_BY[s.id].score!)}/100</span> : null}{" "}
                {s.date ? <em>{fdate(s.date)}</em> : null}
              </li>
            );
          })}
        </ul>
      ) : <p className="empty">No reports match that search. <button className="linkish" type="button" onClick={() => setQ("")}>Clear it</button></p>}
    </>
  );
}
