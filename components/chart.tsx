"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { TRENDS } from "@/lib/data";
import { FORCE, moveKind, q26, q27 } from "@/lib/format";
import { Chip, ForceKey, Img } from "./ui";

const F: ([string, string, number] | null)[] = [
  ["all", "All", TRENDS.length],
  ["new", "New entries", TRENDS.filter((t) => moveKind(t) === "new").length],
  ["up", "Climbers", TRENDS.filter((t) => moveKind(t) === "up").length],
  ["down", "Fallers", TRENDS.filter((t) => moveKind(t) === "down").length],
  null,
  ["tech", FORCE.tech, TRENDS.filter((t) => t.force === "tech").length],
  ["world", FORCE.world, TRENDS.filter((t) => t.force === "world").length],
  ["people", FORCE.people, TRENDS.filter((t) => t.force === "people").length],
];
const isForce = (k: string) => k === "tech" || k === "world" || k === "people";

/* The 2027 chart as photo cards, with one filter at a time. */
export function ChartGrid() {
  const [f, setF] = useState("all");
  const shown = TRENDS.filter((t) => f === "all" || moveKind(t) === f || t.force === f);
  return (
    <>
      <ForceKey />
      <div className="filters" role="group" aria-label="Filter the chart">
        {F.map((x, k) => x ? (
          <button key={x[0]} className={"fb" + (isForce(x[0]) ? " " + x[0] : "")} type="button" aria-pressed={f === x[0]} onClick={() => setF(x[0])}>
            {isForce(x[0]) ? <i className="dot" /> : null}{x[1]} <small>{x[2]}</small>
          </button>
        ) : <span key={k} className="sep" aria-hidden="true" />)}
      </div>
      <p className="vh" aria-live="polite">{shown.length} trends shown</p>
      <ul className="grid plain">
        {shown.map((t, idx) => (
          <li key={`${f}-${t.slug}`} className="card-in" style={{ "--st": Math.min(idx, 10) } as CSSProperties} data-force={t.force}>
            <Link className="tile card" href={`/trends/${t.slug}`}>
              <Img t={t} sizes="(max-width:560px) 46vw, 280px" />
              <span className="meta">
                <span className="pos">{q27(t.r27)}</span>
                <span className="nm">{t.name}</span>
                <span className="tags"><Chip t={t} /><span className="was">{t.r26 == null ? "" : "2026: " + q26(t.r26)}</span></span>
                <span className="ln">{t.line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
