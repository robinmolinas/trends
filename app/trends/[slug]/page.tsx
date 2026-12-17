import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LensBox } from "@/components/lensbox";
import { Chip, Icon, Img } from "@/components/ui";
import { BY, NS, RP, TRENDS } from "@/lib/data";
import { FORCE, GRADE, place, place26, q27, VLAB } from "@/lib/format";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => TRENDS.map((t) => ({ slug: t.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = BY[(await params).slug];
  return t ? { title: t.name, description: t.line, openGraph: { images: [t.imgL] } } : {};
}

export default async function Page({ params }: P) {
  const { slug } = await params, t = BY[slug];
  if (!t) notFound();
  const k = TRENDS.indexOf(t), pv = TRENDS[(k - 1 + TRENDS.length) % TRENDS.length], nx = TRENDS[(k + 1) % TRENDS.length];
  const r = RP[slug], g = r ? GRADE[r.verdict] || ["g-mixed", r.verdict] : null;
  return (
    <div className="wrap tp">
      <Link className="back" href="/2027"><Icon.back />The 2027 chart</Link>
      <div className="tp-hero tp-anim">
        <Img t={t} sizes="(max-width:800px) 92vw, 460px" eager />
        <div>
          <div className="pl">
            <span className="pos" aria-label={`${place(t.r27)} on the 2027 chart`}>{q27(t.r27)}</span>
            <span className="m">
              <span className={`force ${t.force}`}><i className="dot" />{FORCE[t.force]}</span>
              <span><Chip t={t} /> {t.v27.toFixed(1)}% of the 2027 conversation</span>
            </span>
          </div>
          <h1>{t.name}</h1>
          <p className="say">{t.line}</p>
          <p className="orig">In {t.n27} of {NS} reports for 2027. In the reports: {t.title}</p>
        </div>
      </div>
      <ol className="tl" data-reveal="" aria-label="This trend across two years">
        <li>
          <span className="y">2026</span>
          {r && g ? <><span className="p">{place26(r.r26)} on the chart</span><span><span className={`grade ${g[0]}`}>{g[1]}</span></span><span className="d">{r.happened}</span></>
            : <><span className="p">Not in the 2026 atlas</span><span className="d">A new trend this year: no 2026 forecast to grade.</span></>}
        </li>
        <li><span className="y">2027</span><span className="p">{place(t.r27)} on the chart</span><span><Chip t={t} /></span><span className="d">{t.change}</span></li>
      </ol>
      <LensBox slug={slug} />
      <div className="tp-cols">
        <div>
          <div className="blk" data-reveal=""><h2>What it is</h2><p>{t.what}</p></div>
          <div className="blk" data-reveal=""><h2>Why it matters in 2027</h2><p>{t.why}</p></div>
          <div className="blk" data-reveal=""><h2>The other side</h2><p>{t.other}</p></div>
          {r && g ? (
            <div className="blk" data-reveal="">
              <h2>The 2026 forecast, graded</h2>
              <div className="last">
                <span className={`grade ${g[0]}`}>{g[1]}</span>
                <dl><div><dt>They said</dt><dd>{r.said}</dd></div><div><dt>What happened</dt><dd>{r.happened}</dd></div></dl>
                <details>
                  <summary>All {r.rows.length} predictions and the evidence</summary>
                  {r.rows.map((p, n) => <div className="pr" key={n}><span className="v">{VLAB[p.v] || p.v}</span> · {p.p}<p>{p.a}</p></div>)}
                </details>
              </div>
            </div>
          ) : null}
        </div>
        <div>
          <div className="blk" data-reveal=""><h2>What the 2027 reports say</h2><ul className="plain ev">{t.evidence.map((e, n) => <li key={n}><b>{e.pub}</b>: {e.claim}</li>)}</ul></div>
        </div>
      </div>
      <nav className="tp-nav" data-reveal="" aria-label="Other trends">
        <Link className="ib" href={`/trends/${pv.slug}`} aria-label={`Previous trend: ${q27(pv.r27)}. ${pv.name}`}><Icon.back /><span>{q27(pv.r27)}. {pv.name}</span></Link>
        <Link className="ib" href={`/trends/${nx.slug}`} aria-label={`Next trend: ${q27(nx.r27)}. ${nx.name}`}><span>{q27(nx.r27)}. {nx.name}</span><Icon.arrow /></Link>
      </nav>
    </div>
  );
}
