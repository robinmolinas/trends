"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { BY, LINKS, NS, NS26, SHARES, SOURCES26, SOURCES27, TRENDS, type Trend } from "@/lib/data";
import { COL, FORCE, move, place, place26, q26, q27 } from "@/lib/format";
import { fitMap, wrapName, type Bubble } from "@/lib/layout";
import { Chip, ForceKey, Icon } from "./ui";

type View = "rank" | "bub";
type Yr = "2026" | "2027";
const SRC = { "2027": Object.fromEntries(SOURCES27.map((s) => [s.id, s])), "2026": Object.fromEntries(SOURCES26.map((s) => [s.id, s])) };
const N26 = TRENDS.filter((t) => t.r26 != null).length;
const shared = (slug: string, yr: Yr) => {
  const L = LINKS[yr], mine = new Set(L[slug] || []);
  return TRENDS.filter((t) => t.slug !== slug && (yr === "2027" || t.r26 != null))
    .map((t) => ({ t, n: (L[t.slug] || []).filter((x) => mine.has(x)).length }))
    .filter((x) => x.n).sort((a, b) => b.n - a.n);
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Track an element's width. */
function useWidth<T extends Element>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function MapView({ view: view0 }: { view: View }) {
  const [view, setView] = useState<View>(view0);
  const change = (v: View) => { setView(v); window.history.replaceState(null, "", v === "rank" ? "/map" : "/map/links"); };
  return (
    <section className="band first" aria-labelledby="h-map">
      <div className="wrap">
        <div className="head">
          <h1 id="h-map">The map</h1>
          <p>{view === "rank"
            ? <>What is first in people&apos;s minds, what is second, and how that changed: <b>every trend&apos;s place in 2026 joined to its place in 2027.</b> Click a name to open the trend.</>
            : <>Every trend as a bubble, sized by its share of that year&apos;s conversation. <b>Pick a bubble to see the trends that share its reports</b>, and switch years to watch the conversation move.</>}</p>
        </div>
        {view === "rank" ? <Ranking bar={<MapTools view={view} onChange={change} />} /> : <Bubbles bar={<MapTools view={view} onChange={change} />} />}
      </div>
    </section>
  );
}

/* View switch with the colour key beside it, on one row. */
function MapTools({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return <div className="mapl"><ViewSwitch view={view} onChange={onChange} /><ForceKey compact /></div>;
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="filters" role="group" aria-label="View">
      <button className="fb" type="button" aria-pressed={view === "rank"} onClick={() => onChange("rank")}><Icon.ranking />Ranking</button>
      <button className="fb" type="button" aria-pressed={view === "bub"} onClick={() => onChange("bub")}><Icon.bubbles />Bubbles and links</button>
    </div>
  );
}

/* ---------- ranking: a bump chart from the 2026 order to the 2027 order ---------- */
function Ranking({ bar }: { bar: React.ReactNode }) {
  const router = useRouter();
  const [ref, W] = useWidth<HTMLDivElement>();
  const [hl, setHl] = useState<string | null>(null);
  const [rd, setRd] = useState<{ s: string; x: number; y: number } | null>(null);
  const rdRef = useRef<HTMLDivElement>(null);
  const [rdPos, setRdPos] = useState({ left: 0, top: 0 });

  const g = useMemo(() => {
    if (!W) return null;
    const narrow = W < 680, row = narrow ? 24 : 26, top = 34, fs = narrow ? 12 : 14;
    const L = TRENDS.filter((t) => t.r26 != null).sort((a, b) => a.r26! - b.r26! || b.v26! - a.v26!), R = TRENDS;
    const x1 = narrow ? 40 : 300, x2 = W - (narrow ? 206 : 330), n = R.length, H = top + n * row + 10;
    const ya = (i: number) => top + (i + 0.5) * ((n * row) / L.length), yb = (i: number) => top + (i + 0.5) * row;
    const tr = (s: string) => (narrow && s.length > 27 ? s.slice(0, 26) + "…" : s);
    const ia = Object.fromEntries(L.map((t, i) => [t.slug, i]));
    return { narrow, fs, L, R, x1, x2, H, ya, yb, tr, ia };
  }, [W]);

  useEffect(() => {
    if (!rd || !rdRef.current) return;
    const w = rdRef.current.offsetWidth, h = rdRef.current.offsetHeight;
    const left = rd.x > W / 2 ? rd.x - w - 24 : rd.x + 24;
    setRdPos({ left: Math.max(0, Math.min(W - w, left)), top: Math.max(0, rd.y - h / 2) });
  }, [rd, W]);

  const at = (e: { clientX: number; clientY: number }) => { const r = ref.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const over = (e: PointerEvent<SVGSVGElement>) => {
    const l = (e.target as Element).closest<SVGElement>("[data-s]");
    const s = l?.dataset.s || null;
    setHl(s);
    setRd(s ? { s, ...at(e) } : null);
  };
  const focus = (s: string, el: Element) => { const b = el.getBoundingClientRect(); setHl(s); setRd({ s, ...at({ clientX: b.left, clientY: b.top }) }); };
  const open = (s: string) => router.push(`/trends/${s}`);
  const key = (e: KeyboardEvent, s: string) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(s); } };
  const on = (s: string) => (hl === s ? "on" : undefined);
  const t = rd && BY[rd.s];

  return (
    <>
      <div className="mapbar">{bar}</div>
      <div id="mv-rank" ref={ref}>
        {t ? (
          <div className="rd" ref={rdRef} style={rdPos} aria-hidden="true">
            <b>{t.name}</b>
            <div className="r">
              <span>2026</span><span>{t.r26 == null ? "not in the atlas" : place26(t.r26)}</span><span>{t.v26 == null ? "" : t.v26.toFixed(1) + "%"}</span>
              <span>2027</span><span>{place(t.r27)}</span><span>{t.v27.toFixed(1)}%</span>
            </div>
            <Chip t={t} />
          </div>
        ) : null}
        {g ? (
          <svg className={hl ? "hl" : undefined} viewBox={`0 0 ${W} ${g.H}`} height={g.H} role="group" aria-label="Each trend's 2026 position joined to its 2027 position"
            onPointerOver={over} onPointerMove={over} onPointerLeave={() => { setHl(null); setRd(null); }}>
            <text x={g.x1} y="14" textAnchor="end" className="s" fontSize="13" fontWeight="700">2026</text>
            <text x={g.x2} y="14" className="s" fontSize="13" fontWeight="700">2027</text>
            {g.R.map((t, i) => {
              const m = move(t), c = COL[t.force], y2 = g.yb(i);
              const y1 = m != null ? g.ya(g.ia[t.slug]) : 0;
              return (
                <g key={t.slug}>
                  {m != null ? <>
                    <path data-s={t.slug} pathLength={1} className={"rline" + (hl === t.slug ? " on" : "")} style={{ "--i": i } as CSSProperties} d={`M${g.x1} ${y1} C${(g.x1 + g.x2) / 2} ${y1} ${(g.x1 + g.x2) / 2} ${y2} ${g.x2} ${y2}`} fill="none" stroke={c} strokeWidth={Math.abs(m) >= 3 ? 3 : 1.6} strokeLinecap="round" />
                    <circle data-s={t.slug} className={on(t.slug)} cx={g.x1} cy={y1} r="4" fill={c} />
                  </> : null}
                  <circle data-s={t.slug} className={on(t.slug)} cx={g.x2} cy={y2} r={m == null ? 6 : 4} fill={c} />
                  <g className={"lab" + (hl === t.slug ? " on" : "")} data-s={t.slug} tabIndex={0} role="link" aria-label={`${q27(t.r27)}. ${t.name}${g.narrow ? "" : " " + t.v27.toFixed(1) + "%"}, ${t.r26 == null ? "new in 2027" : "from " + q26(t.r26) + " in 2026"}. Open the trend`}
                    onClick={() => open(t.slug)} onKeyDown={(e) => key(e, t.slug)} onFocus={(e) => focus(t.slug, e.currentTarget)} onBlur={() => { setHl(null); setRd(null); }}>
                    <text x={g.x2 + 12} y={y2 + 4.5} fontSize={g.fs} fontWeight={m == null || Math.abs(m) >= 3 ? 700 : 400}>
                      {q27(t.r27)}. {g.tr(t.name)}{g.narrow ? null : <tspan className="s" fontWeight="400"> {t.v27.toFixed(1)}%</tspan>}
                    </text>
                  </g>
                </g>
              );
            })}
            {g.L.map((t, i) => (
              <g key={t.slug} className={"lab" + (hl === t.slug ? " on" : "")} data-s={t.slug} aria-hidden="true" onClick={() => open(t.slug)}>
                <text x={g.x1 - 12} y={g.ya(i) + 4.5} textAnchor="end" fontSize={g.fs}>
                  {g.narrow ? q26(t.r26!) : <><tspan className="s">{t.v26!.toFixed(1)}% </tspan>{g.tr(t.name)} {q26(t.r26!)}</>}
                </text>
              </g>
            ))}
          </svg>
        ) : <div className="ph" style={{ height: 34 + TRENDS.length * 26 + 10 }} />}
        <p className="note">Position is each trend&apos;s share of the conversation: how often that year&apos;s reports point to it. Hover or tap a name to follow its line; click it to open the trend.</p>
      </div>
    </>
  );
}

/* ---------- bubbles and links ---------- */
function Bubbles({ bar }: { bar: React.ReactNode }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [year, setYear] = useState<Yr>("2027");
  const [sel, setSel] = useState<string | null>(null);
  const [anim, setAnim] = useState<{ from: Record<string, Bubble>; q: number } | null>(null);
  const raf = useRef(0);
  const MF = useMemo(() => (W ? fitMap(W) : null), [W]);

  const switchYear = (y: Yr) => {
    if (y === year || !MF) return;
    const from = MF.L[year];
    setYear(y);
    cancelAnimationFrame(raf.current);
    if (reduced()) { setAnim(null); return; }
    const t0 = performance.now();
    const step = (now: number) => { const p = Math.min(1, (now - t0) / 900); setAnim(p < 1 ? { from, q: 1 - Math.pow(1 - p, 4) } : null); if (p < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const pick = useCallback((s: string) => setSel((v) => (v === s ? null : s)), []);
  const t = sel ? BY[sel] : null, inYr = !!t && (year === "2027" || t.r26 != null);

  let svg = null;
  if (MF) {
    const to = MF.L[year], from = anim ? anim.from : to, q = anim ? anim.q : 1, narrow = MF.W < 640;
    const sh = Object.fromEntries(SHARES.map((s) => [s.force, year === "2027" ? s.b : s.a]));
    const pos: Record<string, { x: number; y: number; r: number }> = {};
    for (const tt of TRENDS) {
      const a = from[tt.slug], b = to[tt.slug];
      if (!a && !b) continue;
      const A0 = a || { ...b, r: 0 }, B0 = b || { ...a, r: 0 };
      pos[tt.slug] = { x: A0.x + (B0.x - A0.x) * q, y: A0.y + (B0.y - A0.y) * q, r: A0.r + (B0.r - A0.r) * q };
    }
    const s = sel && pos[sel] && to[sel] ? sel : null, nb = s ? shared(s, year).slice(0, 6) : [], nbs = new Set(nb.map((x) => x.t.slug)), max = nb[0]?.n || 1;
    svg = (
      <svg viewBox={`0 0 ${MF.W} ${MF.H}`} height={MF.H} role="group" aria-label={`Bubble map of the ${year} trends`}
        onClick={(e) => { if (!(e.target as Element).closest("[data-b]") && sel) setSel(null); }}>
        {narrow ? null : (["tech", "world", "people"] as const).map((f, i) => (
          <text key={f} className="cl" x={MF.W * (0.2 + 0.3 * i)} y="18" textAnchor="middle" fontSize="16">{FORCE[f]} <tspan className="s">{Math.round(sh[f])}%</tspan></text>
        ))}
        {s && q >= 1 ? nb.filter((x) => pos[x.t.slug]).map((x) => {
          const a = pos[s], b = pos[x.t.slug];
          return <line key={x.t.slug} className="lk" x1={a.x.toFixed(1)} y1={a.y.toFixed(1)} x2={b.x.toFixed(1)} y2={b.y.toFixed(1)} strokeWidth={(1.5 + (4.5 * x.n) / max).toFixed(1)} />;
        }) : null}
        {TRENDS.map((tt) => {
          const P = pos[tt.slug];
          if (!P || P.r < 0.5) return null;
          const { x, y, r } = P, fs = Math.max(10, Math.min(15, r / 3.6)), lines = r >= 30 ? wrapName(tt.name, r, fs) : null;
          const v = year === "2027" ? tt.v27 : tt.v26;
          return (
            <g key={tt.slug} className={"b" + (tt.slug === s ? " on" : "") + (nbs.has(tt.slug) ? " nb" : "")} data-b={tt.slug} tabIndex={to[tt.slug] ? 0 : -1} role="button" aria-pressed={tt.slug === s}
              aria-label={`${tt.name}, ${v != null ? v.toFixed(1) + "% of the " + year + " conversation" : "not in " + year}`}
              onClick={() => pick(tt.slug)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(tt.slug); } }}>
              <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(1)} fill={COL[tt.force]} stroke="var(--bg)" strokeWidth="1.5" />
              {lines ? (
                <text x={x.toFixed(1)} y={(y - (lines.length - 1) * fs * 0.58 + fs * 0.35).toFixed(1)} textAnchor="middle" fontSize={fs.toFixed(1)} fontWeight="800" fill={tt.force === "tech" ? "#fff" : "#0e0e13"}>
                  {lines.map((l, k) => <tspan key={k} x={x.toFixed(1)} dy={k ? fs * 1.12 : 0}>{l}{k < lines.length - 1 ? " " : ""}</tspan>)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <>
      <div className="mapbar">
        {bar}
        <div className="filters" role="group" aria-label="Year">
          <button className="fb" type="button" aria-pressed={year === "2026"} onClick={() => switchYear("2026")}>2026 <small>{N26} trends</small></button>
          <button className="fb" type="button" aria-pressed={year === "2027"} onClick={() => switchYear("2027")}>2027 <small>{TRENDS.length} trends</small></button>
        </div>
      </div>
      <div className="mgrid">
        <div id="map" ref={ref} className={sel && inYr ? "sel" : undefined}>{svg || <div className="ph" style={{ height: 560 }} />}</div>
        <aside className="mpanel" aria-live="polite">
          {t && inYr ? <Panel t={t} year={year} onPick={(s) => setSel(s)} /> : (
            <>
              <p className="k first">Bubbles and links</p>
              <p className="hint">Each bubble is a trend, sized by its share of the {year} conversation. <b>Pick one</b> to draw lines to the trends that share the most reports with it, and to list the reports behind it.</p>
              <p className="hint">{year === "2027" ? NS : NS26} reports, {year === "2027" ? TRENDS.length : N26} trends.</p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}

function Panel({ t, year, onPick }: { t: Trend; year: Yr; onPick: (s: string) => void }) {
  const v = (year === "2027" ? t.v27 : t.v26) ?? 0, nb = shared(t.slug, year).slice(0, 6);
  const ss = (LINKS[year][t.slug] || []).map((id) => SRC[year][id]).filter(Boolean).sort((a, b) => (a.publisher || "").localeCompare(b.publisher || ""));
  return (
    <>
      <span className={`chip new ${t.force}`}>{FORCE[t.force]}</span>
      <h3>{t.name}</h3>
      <p className="hint flush">{year === "2027" ? place(t.r27) : place26(t.r26!)} on the {year} chart, {v.toFixed(1)}% of the conversation.</p>
      {nb.length ? (
        <>
          <p className="k">Shares the most reports with</p>
          <ul>{nb.map((x) => <li key={x.t.slug}><button type="button" onClick={() => onPick(x.t.slug)}><i className={`dot ${x.t.force}`} /><span>{x.t.name}</span><span className="n">{x.n} report{x.n > 1 ? "s" : ""}</span></button></li>)}</ul>
        </>
      ) : null}
      <p className="k">The {ss.length} report{ss.length === 1 ? "" : "s"} behind it in {year}</p>
      <ul>
        {ss.slice(0, 10).map((s) => (
          <li key={s.id}>{s.url && s.url.startsWith("https://") ? <a href={s.url} target="_blank" rel="noopener"><span>{s.publisher || s.title}</span><Icon.external /></a> : <span className="nolink">{s.publisher || s.title}</span>}</li>
        ))}
      </ul>
      {ss.length > 10 ? <p className="hint more-n">and {ss.length - 10} more on the trend page.</p> : null}
      <Link className="btn solid" href={`/trends/${t.slug}`}>Open the trend <Icon.arrow /></Link>
    </>
  );
}
