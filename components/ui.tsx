import type { CSSProperties, ReactNode } from "react";
import { TRENDS, type Force, type Trend } from "@/lib/data";
import { FORCE, FORCE_WHAT, move } from "@/lib/format";

/* One icon family: 24px grid, 2px round strokes. */
const S = ({ children, w = 2 }: { children: ReactNode; w?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const Icon = {
  arrow: () => <S w={2.2}><path d="M5 12h14M13 6l6 6-6 6" /></S>,
  back: () => <S w={2.2}><path d="M19 12H5M11 6l-6 6 6 6" /></S>,
  up: () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" /></svg>,
  down: () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" /></svg>,
  same: () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2.5 6h7" /></svg>,
  plus: () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>,
  target: () => <S><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></S>,
  chat: () => <S><path d="M4 5h16v11H9l-5 4z" /><path d="M8.5 9.5h7M8.5 12.5h4" /></S>,
  send: () => <S w={2.4}><path d="M12 19V5M6 11l6-6 6 6" /></S>,
  copy: () => <S><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></S>,
  link: () => <S><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></S>,
  search: () => <S><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></S>,
  ranking: () => <S><path d="M3 17l5-6 4 3 8-9" /><path d="M15 5h5v5" /></S>,
  bubbles: () => <S><circle cx="7" cy="8" r="4" /><circle cx="17" cy="7" r="3" /><circle cx="14" cy="17" r="4" /><path d="M10.5 10l2 3.5M15.5 9.5l-.8 3.6" /></S>,
  radar: () => <S w={1.9}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><path d="M12 12l6.4-6.4" /></S>,
  incoming: () => <S w={1.9}><circle cx="10" cy="14" r="7" strokeDasharray="2.6 2.6" /><path d="M21 3l-8.5 8.5" /><path d="M12 6.5v5.5h5.5" /></S>,
  role: () => <S w={1.9}><rect x="3" y="7.5" width="18" height="12.5" rx="2.5" /><path d="M8.5 7.5V5.8A1.8 1.8 0 0 1 10.3 4h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7M3 13h18" /></S>,
  less: () => <S w={1.9}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v9M8.5 13l3.5 3.5 3.5-3.5" /></S>,
  external: () => <S><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></S>,
  sun: () => <S><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></S>,
  moon: () => <S><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" /></S>,
};

export function Img({ t, sizes, eager, className }: { t: Trend; sizes: string; eager?: boolean; className?: string }) {
  const style = className?.includes("chroma") ? ({ "--src": `url(${t.img})` } as CSSProperties) : undefined;
  return (
    <span className={"im" + (className ? " " + className : "")} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 480/960 webp, no optimiser needed */}
      <img src={t.img} srcSet={`${t.img} 480w, ${t.imgL} 960w`} sizes={sizes} alt={t.alt} width={480} height={480}
        loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} />
    </span>
  );
}

const FORCES: Force[] = ["tech", "world", "people"];

/* Colour key: what blue, red and yellow mean wherever trends are coloured. */
export function ForceKey({ compact }: { compact?: boolean }) {
  return (
    <div className={"fkey" + (compact ? " compact" : "")}>
      <p className="fkey-h">{compact ? "Colour:" : "Colour shows what drives each trend"}</p>
      <ul className="plain">
        {FORCES.map((f) => (
          <li key={f} className={f}>
            <i className="sw" aria-hidden="true" />
            <span><b>{FORCE[f]}</b>{compact ? null : <> <small>{TRENDS.filter((t) => t.force === f).length} trends</small><span className="fw">{FORCE_WHAT[f]}</span></>}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Chip({ t }: { t: Trend }) {
  const m = move(t);
  if (m == null) return <span className={`chip new ${t.force}`}>New</span>;
  if (m > 0) return <span className="chip up"><Icon.up />Up {m}</span>;
  if (m < 0) return <span className="chip down"><Icon.down />Down {-m}</span>;
  return <span className="chip same"><Icon.same />Same</span>;
}

export function Cite({ pubs }: { pubs?: string[] }) {
  if (!pubs || !pubs.length) return null;
  return (
    <> <cite>{pubs.map((p, i) => (<span key={p}><span className={p.length > 26 ? "lg" : undefined}>{p}</span>{i < pubs.length - 1 ? ", " : ""}</span>))}</cite></>
  );
}

export function Head({ id, title, children, level = 1 }: { id: string; title: string; children?: ReactNode; level?: 1 | 2 }) {
  const H = level === 1 ? "h1" : "h2";
  return (
    <div className="head">
      <H id={id} tabIndex={-1}>{title}</H>
      {children ? <p>{children}</p> : null}
    </div>
  );
}
