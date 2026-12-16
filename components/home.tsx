"use client";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { BY, CRAFTS, INDUSTRIES, LC, LI, NS, NS26, RP, TRENDS, type Lens } from "@/lib/data";
import { GRADE, place } from "@/lib/format";
import { lensName, lensPath, setLens as saveLens } from "@/lib/lens";
import { rankTrends, terms, stem, type Answer, type PackLine } from "@/lib/ask";
import { copyText } from "./chrome";
import { Group, RowCard } from "./brief";
import { Chip, Icon, Img } from "./ui";

type Tab = "for" | "ask";
type AskState =
  | { k: "idle" }
  | { k: "short" }
  | { k: "thinking"; n: number; m: number }
  | { k: "answer"; q: string; lens: string; a: Answer; ev: PackLine[] }
  | { k: "hits"; q: string; note?: string }
  | { k: "error"; msg: string };

const smooth = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const TITLE = "What 2027 means for you.";
const SUB = "Start with your world, or with your brief.";

/* Moving colour field behind the hero: CSS loops, plus a slight pull towards the pointer.
   Pauses when the hero is off screen; still under reduced motion. */
function Blobs() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current, host = el?.parentElement;
    if (!el || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0;
    const tick = () => {
      x += (tx - x) * 0.06; y += (ty - y) * 0.06;
      el.style.setProperty("--px", x.toFixed(2)); el.style.setProperty("--py", y.toFixed(2));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.01 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([en]) => el.classList.toggle("off", !en.isIntersecting));
    io.observe(host); host.addEventListener("pointermove", move);
    return () => { io.disconnect(); host.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, []);
  return <div className="blobs" ref={ref} aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" /></div>;
}

/* Hero title split into words for a once-only staggered entrance. */
function Split({ text, from = 0 }: { text: string; from?: number }) {
  return <>{text.split(" ").map((w, k) => <span key={k}><span className="w" style={{ "--d": from + k } as CSSProperties}>{w}</span>{" "}</span>)}</>;
}

const lessFor = (i?: Lens, c?: Lens) => {
  const shown = new Set([...(i ? i.cards : []), ...(c ? c.cards : [])].map((x) => x.trend)), seen = new Set<string>();
  return [...(i ? i.less : []), ...(c ? c.less : [])].filter((x) => BY[x.trend] && !shown.has(x.trend) && !seen.has(x.trend) && (seen.add(x.trend), true));
};

function briefText(i: Lens | undefined, c: Lens | undefined, url: string) {
  const L: string[] = [];
  L.push(`What the 2027 trends mean for ${i && c ? `${i.short}, as ${c.as}` : i ? i.short : `you as ${c?.as}`}`,
    `From the Trends Atlas: ${TRENDS.length} trends ranked from ${NS} published reports. Facts are sourced; headlines, readings and moves are ours.`, "");
  [i?.intro, c?.intro].filter(Boolean).forEach((s) => L.push(s as string, ""));
  const blk = (title: string, cs: Lens["cards"]) => {
    if (!cs.length) return;
    L.push(title.toUpperCase(), "");
    cs.forEach((x, n) => {
      const t = BY[x.trend];
      if (!t) return;
      L.push(`${n + 1}. ${t.name} (${place(t.r27)} on the chart): ${x.headline}`, `   What's changing: ${x.changing}${x.pubs.length ? " (" + x.pubs.join(", ") + ")" : ""}`, `   What it means: ${x.means}`);
      if (x.watch) L.push(`   Watch out: ${x.watch}${x.watch_pubs.length ? " (" + x.watch_pubs.join(", ") + ")" : ""}`);
      L.push(`   Do this month: ${x.do}`, `   Signal to watch: ${x.signal}`, "");
    });
  };
  if (i) { blk("Already on your radar", i.cards.filter((x) => x.group !== "outside")); blk("Heading your way from outside", i.cards.filter((x) => x.group === "outside")); }
  if (c) blk("For your work as " + c.as, c.cards);
  const less = lessFor(i, c);
  if (less.length) { L.push("SMALLER FOR YOU THAN THE CHART SUGGESTS", ""); less.forEach((x) => L.push(`- ${BY[x.trend].name}: ${x.why}`)); L.push(""); }
  L.push(url);
  return L.join("\n");
}

/* Highlight the reader's words in a line of text. */
function Mark({ text, ts }: { text: string; ts: string[] }) {
  const st = ts.map(stem).filter((s) => s.length >= 3).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!st.length) return <>{text}</>;
  const re = new RegExp(`\\b(${st.join("|")})\\w*`, "gi"), out: ReactNode[] = [];
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(text))) { out.push(text.slice(last, m.index), <mark key={m.index}>{m[0]}</mark>); last = m.index + m[0].length; }
  out.push(text.slice(last));
  return <>{out}</>;
}

function suggestions(i?: Lens) {
  const w = i ? i.short : "";
  return i
    ? [`We're launching a new product in ${w} next spring. What should we watch?`, `What's the biggest blind spot for ${w}?`, `How will AI shopping assistants change ${w}?`, `Which 2026 forecasts about ${w} came true?`]
    : ["We launch a haircare line in Germany next spring. What should we watch?", "What do the reports say about AI and junior jobs?", "How is the energy shock changing consumer spending?", "Which 2026 forecasts came true?"];
}

const ERR: Record<string, string> = {
  rate_limited: "Too many questions at once. Wait a minute, then ask again.",
  too_long: "That brief is too long. Paste the key paragraph.",
  bad_request: "That brief could not be read. Try rewording it.",
};

export function Home({ ind: ind0 = "", craft: craft0 = "", tab: tab0 = "for" }: { ind?: string; craft?: string; tab?: Tab }) {
  const [tab, setTabS] = useState<Tab>(tab0);
  const [ind, setInd] = useState(ind0);
  const [craft, setCraft] = useState(craft0);
  const [picked, setPicked] = useState(!!(ind0 || craft0));
  const [q, setQ] = useState("");
  const [st, setSt] = useState<AskState>({ k: "idle" });
  const ctl = useRef<AbortController | null>(null);
  const segRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const aqRef = useRef<HTMLTextAreaElement>(null);
  const indRef = useRef<HTMLSelectElement>(null);
  const briefRef = useRef<HTMLElement>(null);
  const askRef = useRef<HTMLElement>(null);
  const i = LI[ind], c = LC[craft];
  const name = lensName(i, c);

  /* the route's lens wins; on the bare home page, bring back the saved one */
  useEffect(() => {
    if (ind0 || craft0) { saveLens(ind0, craft0); return; }
    try {
      const v = JSON.parse(localStorage.getItem("atlas-lens") || "null");
      if (Array.isArray(v)) { if (LI[v[0]]) setInd(v[0]); if (LC[v[1]]) setCraft(v[1]); }
    } catch { /* storage blocked */ }
  }, [ind0, craft0]);

  const url = (p: string) => window.history.replaceState(null, "", p);
  const changeLens = (a: string, b: string) => {
    setInd(a); setCraft(b); setPicked(!!(a || b)); saveLens(a, b);
    if (tab === "for") url(lensPath(a, b));
  };

  const thumb = useCallback(() => {
    const b = segRef.current?.querySelector<HTMLElement>("[aria-selected=true]"), t = thumbRef.current;
    if (b && t && b.offsetWidth) { t.style.left = b.offsetLeft + "px"; t.style.width = b.offsetWidth + "px"; }
  }, []);
  useLayoutEffect(thumb, [tab, thumb]);
  useEffect(() => {
    const ro = new ResizeObserver(thumb);
    if (segRef.current) ro.observe(segRef.current);
    return () => ro.disconnect();
  }, [thumb]);

  const setTab = (k: Tab, focus?: boolean) => {
    setTabS(k);
    url(k === "ask" ? "/ask" : lensPath(ind, craft));
    if (focus) requestAnimationFrame(() => (k === "for" ? indRef.current : aqRef.current)?.focus({ preventScroll: true }));
  };
  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const k = tab === "for" ? "ask" : "for";
    setTab(k);
    requestAnimationFrame(() => segRef.current?.querySelector<HTMLElement>(`#tab-${k}`)?.focus());
  };

  const ask = useCallback(async (text: string) => {
    const qq = text.trim();
    setTabS("ask");
    if (terms(qq).length < 1) { setSt({ k: "short" }); return; }
    ctl.current?.abort();
    const ac = new AbortController();
    ctl.current = ac;
    const top = rankTrends(qq, i, c).filter((x) => x.s > 0).slice(0, 8);
    setSt({ k: "thinking", n: Math.max(top.length, 6), m: Math.max(top.length, 6) * 4 });
    requestAnimationFrame(() => askRef.current?.scrollIntoView({ behavior: smooth(), block: "start" }));
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: qq, ind, craft }), signal: ac.signal });
      const d = await r.json().catch(() => ({ ok: false, code: "upstream" }));
      if (ac.signal.aborted) return;
      if (d.ok) setSt({ k: "answer", q: qq, lens: lensName(i, c), a: d.answer, ev: d.ev });
      else if (ERR[d.code]) setSt({ k: "error", msg: ERR[d.code] });
      else setSt({ k: "hits", q: qq, note: d.code === "off" ? "Written answers are not switched on yet. Here are the trends and lines that match your words." : "The written answer could not be finished just now. Here are the trends and lines that match your words." });
    } catch (e) {
      if ((e as Error).name === "AbortError") { setSt({ k: "idle" }); return; }
      setSt({ k: "hits", q: qq, note: "The written answer could not be reached. Here are the trends and lines that match your words." });
    }
  }, [i, c, ind, craft]);

  /* /ask?q=… asks straight away */
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current || tab0 !== "ask") return;
    asked.current = true;
    const qq = new URLSearchParams(window.location.search).get("q");
    if (qq) { setQ(qq); ask(qq); }
    else aqRef.current?.focus({ preventScroll: true });
  }, [tab0, ask]);

  const hasAns = st.k !== "idle";
  const compact = tab === "for" ? picked : hasAns;
  const sugs = suggestions(i);
  const nIn = i ? i.cards.filter((x) => x.group !== "outside").length : 0, blind = i ? i.cards.filter((x) => x.group === "outside").length : 0;

  return (
    <>
      <div className={"hero2" + (compact ? " compact" : "")}>
        <Blobs />
        <div className="wrap hc">
          <h1 aria-label={`${TITLE} ${SUB}`}>
            <span aria-hidden="true"><Split text={TITLE} /><span className="l2"><Split text={SUB} from={4} /></span></span>
          </h1>
          <div className="panel">
            <div className="seg" role="tablist" aria-label="Two ways in" ref={segRef} onKeyDown={onTabKey}>
              <span className="thumb" ref={thumbRef} aria-hidden="true" />
              <button type="button" role="tab" id="tab-for" aria-controls="p-for" aria-selected={tab === "for"} tabIndex={tab === "for" ? 0 : -1} onClick={() => setTab("for")}><Icon.target />For you</button>
              <button type="button" role="tab" id="tab-ask" aria-controls="p-ask" aria-selected={tab === "ask"} tabIndex={tab === "ask" ? 0 : -1} onClick={() => setTab("ask")}><Icon.chat />Ask<span className="lg2">&nbsp;with your brief</span></button>
            </div>

            <div className="pp" role="tabpanel" id="p-for" aria-labelledby="tab-for" hidden={tab !== "for"}>
              <div className="pick" role="group" aria-label="Choose your lens">
                <span className="pg"><label htmlFor="l-ind">I work in</label>
                <span className="sel">
                  <span className="v" aria-hidden="true">{i ? i.short : "any industry"}</span>
                  <select id="l-ind" ref={indRef} value={ind} onChange={(e) => changeLens(e.target.value, craft)}>
                    <option value="">any industry</option>
                    {INDUSTRIES.map((l) => <option key={l.id} value={l.id}>{l.short}</option>)}
                  </select>
                </span></span>
                <span className="pg"><label htmlFor="l-craft">as</label>
                <span className="sel">
                  <span className="v" aria-hidden="true">{c ? c.as : "any role"}</span>
                  <select id="l-craft" value={craft} onChange={(e) => changeLens(ind, e.target.value)}>
                    <option value="">any role</option>
                    {CRAFTS.map((l) => <option key={l.id} value={l.id}>{l.as}</option>)}
                  </select>
                </span></span>
              </div>
              <div className="prow">
                <p className="sub" aria-live="polite">
                  {!i && !c ? "Pick an industry, a role, or both." : (
                    <>
                      {i ? <><b>{nIn + blind} trends</b> for {i.short}, {blind} of them blind spots</> : null}
                      {i && c ? "; " : null}
                      {c ? <><b>{c.cards.length}</b> for your work as {c.as}</> : null}.
                    </>
                  )}
                </p>
                {i || c ? <button className="btn solid" type="button" onClick={() => briefRef.current?.scrollIntoView({ behavior: smooth() })}>See my brief <Icon.arrow /></button> : null}
              </div>
            </div>

            <div className="pp" role="tabpanel" id="p-ask" aria-labelledby="tab-ask" hidden={tab !== "ask"}>
              <form className="composer" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
                <label htmlFor="aq" className="vh">Your brief or question</label>
                <textarea id="aq" ref={aqRef} rows={3} value={q} maxLength={6000} onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); ask(q); } }}
                  placeholder="Paste your brief or ask a question." />
                <div className="ctool">
                  <button type="button" className="lchip" onClick={() => setTab("for", true)} aria-label={name ? `Answering for ${name}. Change it` : "Add your industry or role"}>
                    <Icon.target /><span>{name ? `For ${name}` : "Add your industry"}</span>
                  </button>
                  <span className="kbd" aria-hidden="true">⌘ Enter to send</span>
                  <button className="send" type="submit" aria-label="Ask the atlas" disabled={st.k === "thinking"}><Icon.send /></button>
                </div>
              </form>
              <div className="sugs" role="group" aria-label="Try one of these">
                {sugs.map((s) => <button key={s} className="fb" type="button" onClick={() => { setQ(s); ask(s); }}>{s}</button>)}
              </div>
            </div>
          </div>
          <p className="quick">Or browse <Link href="/2027">the 2027 chart</Link><Link href="/2026">how 2026 went</Link><Link href="/map">the map</Link></p>
        </div>
      </div>

      {tab === "for" ? (
        <section className="band out" aria-label="Your brief" ref={briefRef}>
          <div className="wrap">
            {i || c ? <LensBrief i={i} c={c} onAsk={() => { setTab("ask", true); window.scrollTo({ top: 0, behavior: smooth() }); }} />
              : <IndustryTiles onPick={(a, b) => { changeLens(a, b); requestAnimationFrame(() => briefRef.current?.scrollIntoView({ behavior: smooth() })); }} />}
          </div>
        </section>
      ) : (
        <section className="band out" aria-label="Your answer" ref={askRef} hidden={!hasAns}>
          <div className="wrap"><div className="ares" aria-live="polite">
            <AskOut st={st} onStop={() => ctl.current?.abort()} onNew={() => { window.scrollTo({ top: 0, behavior: smooth() }); aqRef.current?.focus({ preventScroll: true }); aqRef.current?.select(); }} lensI={i} lensC={c} />
          </div></div>
        </section>
      )}
    </>
  );
}

function LensBrief({ i, c, onAsk }: { i?: Lens; c?: Lens; onAsk: () => void }) {
  const title = i && c ? `${i.name}, as ${c.as}` : i ? i.name : `As ${c?.as}`;
  const less = lessFor(i, c);
  const href = () => window.location.origin + lensPath(i?.id || "", c?.id || "");
  const ins = i ? i.cards.filter((x) => x.group !== "outside") : [], out = i ? i.cards.filter((x) => x.group === "outside") : [];
  return (
    <>
      <div className="lsum">
        <div>
          <h2>Your brief: {title}</h2>
          {[i?.intro, c?.intro].filter(Boolean).map((s) => <p className="intro" key={s}>{s}</p>)}
        </div>
        <div className="facts">
          {i ? <p><b>{i.n_src} of the {NS} reports</b> were written by or for {i.short}.</p> : null}
          {c ? <p><b>{c.n_src} reports</b> sit closest to the work of {c.short}.</p> : null}
          <div className="lacts">
            <button className="ib" type="button" onClick={() => copyText(briefText(i, c, href()), "Brief copied as text")}><Icon.copy />Copy brief</button>
            <button className="ib" type="button" onClick={() => copyText(href(), "Link copied")}><Icon.link />Copy link</button>
            <button className="ib" type="button" onClick={onAsk}><Icon.chat />Ask with your own brief</button>
          </div>
        </div>
      </div>
      {i ? (
        <>
          <Group k="in" title="Already on your radar" sub={`${ins.length} trends ${i.short} reports already cover.`} n={ins.length}>
            {ins.map((x, k) => <RowCard key={x.trend} c={x} L={i} ind i={k} />)}
          </Group>
          {out.length ? (
            <Group k="out" title="Heading your way from outside" sub={`${out.length} trends big across the atlas but rare in ${i.short} reports. Your blind spots.`} n={out.length}>
              {out.map((x, k) => <RowCard key={x.trend} c={x} L={i} ind i={k} />)}
            </Group>
          ) : null}
        </>
      ) : null}
      {c ? (
        <Group k="role" title={`For your work as ${c.as}`} sub={`${c.cards.length} trends that change the craft itself.`} n={c.cards.length}>
          {c.cards.map((x, k) => <RowCard key={x.trend} c={x} L={c} ind={false} i={k} />)}
        </Group>
      ) : null}
      {less.length ? (
        <Group k="less" title="Smaller for you than the chart suggests" sub={`${less.length} trends that rank high overall but matter less here.`} n={0}>
          <ul className="plain lless">
            {less.map((x) => {
              const t = BY[x.trend];
              return (
                <li key={x.trend}>
                  <Link className="tile" href={`/trends/${t.slug}`}><Img t={t} sizes="48px" /><span className="nm">{t.name}<small>{place(t.r27)} on the 2027 chart</small></span></Link>
                  <p>{x.why}</p>
                </li>
              );
            })}
          </ul>
        </Group>
      ) : null}
    </>
  );
}

/* one photograph per industry, never the same one twice */
const TILE = (() => {
  const used = new Set<string>();
  return INDUSTRIES.map((l) => {
    const order = [...l.cards.filter((x) => x.group !== "outside"), ...l.cards.filter((x) => x.group === "outside")];
    const f = order.find((x) => BY[x.trend] && !used.has(BY[x.trend].img)) || order[0];
    used.add(BY[f.trend].img);
    return f.trend;
  });
})();

function IndustryTiles({ onPick }: { onPick: (ind: string, craft: string) => void }) {
  return (
    <>
      <h2 className="h-sec">Or start with your industry</h2>
      <div className="inds">
        {INDUSTRIES.map((l, k) => {
          const t = BY[TILE[k]], b = l.cards.filter((x) => x.group === "outside").length;
          return (
            <button key={l.id} className="tile ind" type="button" onClick={() => onPick(l.id, "")}>
              <Img t={t} sizes="(max-width:560px) 92vw, 280px" className="chroma" />
              <span className="nm">{l.name}</span>
              <span className="ct">{l.cards.length} trends to act on, {b} blind spot{b === 1 ? "" : "s"}</span>
            </button>
          );
        })}
      </div>
      <div className="roles" role="group" aria-label="Or start with your role">
        <span>Or by role:</span>
        {CRAFTS.map((l) => <button key={l.id} className="fb" type="button" onClick={() => onPick("", l.id)}>{l.as}</button>)}
      </div>
    </>
  );
}

function AskOut({ st, onStop, onNew, lensI, lensC }: { st: AskState; onStop: () => void; onNew: () => void; lensI?: Lens; lensC?: Lens }) {
  if (st.k === "idle") return null;
  if (st.k === "short") return <p className="empty">Add a few more words to your brief or question.</p>;
  if (st.k === "error") return <p className="empty">{st.msg}</p>;
  if (st.k === "thinking") {
    return (
      <div className="thinking">
        <p><span className="spin" aria-hidden="true" />Reading about {st.m} lines of evidence across {st.n} trends for your brief…</p>
        <i style={{ width: "92%" }} /><i style={{ width: "78%" }} /><i style={{ width: "85%" }} />
        <div><button className="ib" type="button" onClick={onStop}>Stop</button></div>
      </div>
    );
  }
  if (st.k === "hits") return <Hits q={st.q} note={st.note} i={lensI} c={lensC} />;
  return <Written q={st.q} lens={st.lens} a={st.a} ev={st.ev} onNew={onNew} />;
}

function Hits({ q, note, i, c }: { q: string; note?: string; i?: Lens; c?: Lens }) {
  const ts = terms(q), sc = rankTrends(q, i, c).filter((x) => x.s > 0).slice(0, 4);
  if (!sc.length) return <p className="empty">{note ? note + " " : ""}Nothing in either year matches that. Try other words, or browse the <Link href="/2027">2027 chart</Link>.</p>;
  return (
    <>
      {note ? <p className="pnote lead">{note}</p> : null}
      <h3>The trends that answer it</h3>
      <div className="ahits">
        {sc.map(({ t, ev, lens }) => {
          const r = RP[t.slug];
          return (
            <div className="ahit" key={t.slug}>
              <Link className="tile" href={`/trends/${t.slug}`} aria-label={`Open ${t.name}`} tabIndex={-1}><Img t={t} sizes="88px" /></Link>
              <div>
                <Link className="nm" href={`/trends/${t.slug}`}>{t.name}</Link>
                <span className="sub">{place(t.r27)} on the 2027 chart{r ? `, ${(GRADE[r.verdict] || ["", ""])[1].toLowerCase()} in 2026` : ", new in 2027"}</span>
                <p className="ln"><Mark text={t.line} ts={ts} /></p>
                {lens.length ? <ul>{lens.map((x) => <li key={x.headline}><b>For you:</b> <Mark text={x.headline} ts={ts} />. <Mark text={x.do} ts={ts} /></li>)}</ul> : null}
                <ul>{ev.filter((x) => x.s).slice(0, 3).map(({ e, k }) => <li key={k}><b>{e.pub}</b>: <Mark text={e.claim} ts={ts} /></li>)}</ul>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Cites({ ids, map }: { ids: string[]; map: Record<string, PackLine> }) {
  return <>{ids.filter((id) => map[id]).map((id) => <a key={id} className="cit" href={`#ev-${id.slice(1)}`} data-ev={id} aria-label={`Evidence ${id.slice(1)}`}>{id.slice(1)}</a>)}</>;
}

function Written({ q, lens, a, ev, onNew }: { q: string; lens: string; a: Answer; ev: PackLine[]; onNew: () => void }) {
  const map = Object.fromEntries(ev.map((e) => [e.id, e]));
  const evd = useRef<HTMLDetailsElement>(null);
  const [pop, setPop] = useState<{ id: string; x: number; y: number; below: boolean } | null>(null);
  const tm = useRef<ReturnType<typeof setTimeout>>(undefined), last = useRef(0);
  useEffect(() => {
    const hide = () => setPop(null);
    addEventListener("scroll", hide, { passive: true });
    return () => { removeEventListener("scroll", hide); clearTimeout(tm.current); };
  }, []);
  const show = (el: HTMLElement) => {
    const id = el.dataset.ev;
    if (!id) return;
    clearTimeout(tm.current);
    const go = () => { const b = el.getBoundingClientRect(); setPop({ id, x: b.left, y: b.top > 160 ? b.top : b.bottom, below: b.top <= 160 }); last.current = Date.now(); };
    if (Date.now() - last.current < 900) go(); else tm.current = setTimeout(go, 260);
  };
  const hide = () => { clearTimeout(tm.current); setPop((p) => { if (p) last.current = Date.now(); return null; }); };
  const txt = [q, "", a.headline, "", "WHAT TO BE AWARE OF", ...a.aware.map((x) => `- ${BY[x.trend].name}: ${x.point}`), "", "WHAT TO DO", ...a.do.map((x, n) => `${n + 1}. ${x.action}`), "", a.gap ? "NOT COVERED: " + a.gap : "", "From the Trends Atlas"].join("\n");
  const cut = q.length > 220 ? q.slice(0, 217) + "…" : q;
  const p = pop && map[pop.id];
  return (
    <div className="ans"
      onPointerOver={(e) => { const c = (e.target as HTMLElement).closest<HTMLElement>(".cit"); if (c) show(c); }}
      onPointerOut={(e) => { if ((e.target as HTMLElement).closest(".cit")) hide(); }}
      onFocus={(e) => { const c = (e.target as HTMLElement).closest<HTMLElement>(".cit"); if (c) show(c); else hide(); }}
      onClick={(e) => { if ((e.target as HTMLElement).closest(".cit") && evd.current) evd.current.open = true; }}>
      <p className="aq">You asked: &ldquo;{cut}&rdquo;{lens ? ` · for ${lens}` : ""}</p>
      <h2 className="ah">{a.headline}</h2>
      <div className="acols">
        <section>
          <h3>What to be aware of</h3>
          <ol className="aw">
            {a.aware.map((x) => {
              const t = BY[x.trend];
              return (
                <li key={x.trend + x.point.slice(0, 12)}>
                  <Link className="tile" href={`/trends/${t.slug}`} aria-label={`Open ${t.name}`} tabIndex={-1}><Img t={t} sizes="64px" /></Link>
                  <div>
                    <Link className="tn" href={`/trends/${t.slug}`}>{t.name} <Chip t={t} /></Link>
                    <p>{x.point}<Cites ids={x.cites} map={map} /></p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
        <section>
          <h3>What to do</h3>
          <ol className="ado">
            {a.do.map((x) => <li key={x.action}>{x.action}<Cites ids={x.cites} map={map} />{x.trend ? <> <Link href={`/trends/${x.trend}`}>{BY[x.trend].name}</Link></> : null}</li>)}
          </ol>
          {a.gap ? <><h3>What the reports don&apos;t tell you</h3><p className="gap">{a.gap}</p></> : null}
          <div className="lacts top">
            <button className="ib" type="button" onClick={() => copyText(txt, "Answer copied")}><Icon.copy />Copy answer</button>
            <button className="ib" type="button" onClick={onNew}><Icon.chat />Ask something else</button>
          </div>
        </section>
      </div>
      <details className="evd" ref={evd}>
        <summary>The evidence behind this answer: {ev.length} lines from the atlas</summary>
        <ol>
          {ev.map((e) => (
            <li key={e.id} id={`ev-${e.id.slice(1)}`}>
              <span>{e.id.slice(1)}</span>
              <div><b>{e.pub}</b>: {e.claim} <Link href={`/trends/${e.slug}`}>{BY[e.slug]?.name}</Link>{e.url ? <> · <a href={e.url} target="_blank" rel="noopener">report</a></> : null}</div>
            </li>
          ))}
        </ol>
      </details>
      <p className="pnote">Written by an AI model from the evidence lines above only, and checked against nothing else. Facts carry the report&apos;s name; the reading is the model&apos;s.</p>
      {p && pop ? (
        <div className="cpop" role="tooltip" style={{ left: Math.max(12, Math.min(pop.x - 20, (typeof window !== "undefined" ? innerWidth : 1200) - 352)), top: pop.below ? pop.y + 10 : undefined, bottom: pop.below ? undefined : (typeof window !== "undefined" ? innerHeight : 800) - pop.y + 10 }}>
          <b>{pop.id.slice(1)}.</b> <b>{p.pub}</b>: {p.claim}
        </div>
      ) : null}
    </div>
  );
}
