"use client";
import Link from "next/link";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BY, NS, type Card, type Lens } from "@/lib/data";
import { place } from "@/lib/format";
import { Cite, Icon, Img } from "./ui";

/* One trend for one lens: a row that opens in place. */
export function RowCard({ c, L, ind, open, plain, i }: { c: Card; L: Lens; ind: boolean; open?: boolean; plain?: boolean; i?: number }) {
  const t = BY[c.trend];
  if (!t) return null;
  return (
    <details className={i == null ? "brow" : "brow in"} style={i == null ? undefined : ({ "--i": i } as CSSProperties)} open={open}>
      <summary>
        {plain ? null : <Img t={t} sizes="64px" />}
        <span>
          <span className="hl">{c.headline}</span>
          {plain ? null : (
            <span className="mt">
              <b>{t.name}</b>
              <span>{place(t.r27)} on the 2027 chart</span>
              {!ind && c.group === "outside" ? <span className="bs">Outside your craft</span> : null}
            </span>
          )}
        </span>
        <span className="pl" aria-hidden="true"><Icon.plus /></span>
      </summary>
      <div className="rb">
        <dl>
          <div><dt>What&apos;s changing</dt><dd>{c.changing}<Cite pubs={c.pubs} /></dd></div>
          <div><dt>What it means for you</dt><dd>{c.means}</dd></div>
          {c.watch ? <div><dt>Watch out</dt><dd>{c.watch}<Cite pubs={c.watch_pubs} /></dd></div> : null}
        </dl>
        <div className="do">
          <p className="mv"><b>Do this month</b>{c.do}</p>
          <p><b>Signal to watch</b>{c.signal}</p>
          <p className="cnt">
            In {c.n_all} of {NS} reports, {c.n_in ? `${c.n_in} of them among` : "none of"} the {L.n_src} {ind ? `from ${L.short}` : `closest to ${L.short}`}.
          </p>
          {plain ? null : <Link href={`/trends/${t.slug}`}>Open the trend <Icon.arrow /></Link>}
        </div>
      </div>
    </details>
  );
}

const GI = { in: Icon.radar, out: Icon.incoming, role: Icon.role, less: Icon.less };

/* A titled group of rows with one "Open all" control. */
export function Group({ k, title, sub, n, children }: { k: keyof typeof GI; title: string; sub: string; n: number; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [all, setAll] = useState(false);
  const G = GI[k];
  const toggle = () => {
    const next = !all;
    ref.current?.querySelectorAll("details.brow").forEach((d) => ((d as HTMLDetailsElement).open = next));
    setAll(next);
  };
  return (
    <section className={`grp g-${k}`} ref={ref} aria-label={title}>
      <header className="gh">
        <span className="gi" aria-hidden="true"><G /></span>
        <div><h3>{title}</h3><p>{sub}</p></div>
        {n > 1 ? <button className="ib" type="button" aria-expanded={all} onClick={toggle}>{all ? "Close all" : "Open all"}</button> : null}
      </header>
      {children}
    </section>
  );
}
