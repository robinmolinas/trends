/* Ask: pick the evidence that matches a brief, and the prompt that turns it into an answer.
   Shared by the API route (written answers) and the page (keyword fallback). */
import { BY, LC, LI, NS, RP, SOURCES27, TRENDS, type Card, type Evidence, type Lens, type Trend } from "./data";
import { GRADE, move, place } from "./format";

const STOP = new Set(("a an and are as at be by can do does for from has have how i in is it its me my of on or our should so that the their them they this to us was we what when where which who why will with would you your about into more than most next year 2027 2026 brand brands want need make also just like get were been being there here then these those some any each other over such only").split(" "));
export const terms = (q: string) => [...new Set(q.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))];
export const stem = (w: string) => w.replace(/(ing|ers|er|es|s)$/, "");
const hit = (txt: string, ts: string[]) => { const l = (txt || "").toLowerCase(); return ts.reduce((s, w) => s + (l.includes(stem(w)) ? 1 : 0), 0); };

export type Ranked = { t: Trend; s: number; ev: { e: Evidence; k: number; s: number }[]; lens: Card[] };
export function rankTrends(q: string, i?: Lens, c?: Lens): Ranked[] {
  const ts = terms(q);
  return TRENDS.map((t) => {
    const lens = [...(i ? i.cards : []), ...(c ? c.cards : [])].filter((x) => x.trend === t.slug);
    const base = hit(t.name + " " + t.title, ts) * 4 + hit(t.line + " " + t.what, ts) * 2 + hit(t.why + " " + t.change + " " + t.other, ts);
    const ev = t.evidence.map((e, k) => ({ e, k, s: hit(e.claim + " " + e.pub, ts) })).sort((a, b) => b.s - a.s || a.k - b.k);
    return { t, s: base + ev.slice(0, 4).reduce((s, x) => s + x.s, 0) + lens.length * 3, ev, lens };
  }).sort((a, b) => b.s - a.s || a.t.r27 - b.t.r27);
}

export type PackLine = { id: string; slug: string; pub: string; claim: string; kind: "claim" | "lens" | "score"; url: string };
const PUB = Object.fromEntries(SOURCES27.map((s) => [s.publisher.toLowerCase(), s]));
const urlFor = (pub: string) => {
  const l = pub.toLowerCase(), first = l.split(/[ (/]/)[0];
  const s = PUB[l] || (first.length > 2 ? SOURCES27.find((x) => x.publisher.toLowerCase().startsWith(first)) : undefined);
  return s && s.url.startsWith("https://") ? s.url : "";
};
export const lensLabel = (i?: Lens, c?: Lens) => (i && c ? `${i.short}, as ${c.as}` : i ? i.short : c ? String(c.as) : "");

export function buildPack(q: string, ind?: string, craft?: string) {
  const i = ind ? LI[ind] : undefined, c = craft ? LC[craft] : undefined;
  const R = rankTrends(q, i, c), top = R.filter((x) => x.s > 0).slice(0, 8);
  for (const x of R) if (top.length < 6 && !top.includes(x)) top.push(x);
  const ev: PackLine[] = [];
  const add = (slug: string, pub: string, claim: string, kind: PackLine["kind"]) =>
    ev.push({ id: "E" + (ev.length + 1), slug, pub, claim, kind, url: kind === "claim" ? urlFor(pub) : "" });
  for (const { t, ev: E, lens } of top) {
    E.slice(0, 4).forEach((x) => add(t.slug, x.e.pub, x.e.claim, "claim"));
    lens.forEach((x) => add(t.slug, "Trends Atlas, " + lensLabel(i, c), `${x.headline}. ${x.changing} Move: ${x.do}`, "lens"));
    const r = RP[t.slug];
    if (r) add(t.slug, "Trends Atlas 2026 scorecard", `2026 forecast: ${r.said} What happened: ${r.happened} Verdict: ${(GRADE[r.verdict] || ["", r.verdict])[1]}.`, "score");
  }
  return { top: top.map((x) => x.t.slug), ev, lens: lensLabel(i, c) };
}

export function promptFor(q: string, pack: ReturnType<typeof buildPack>) {
  const idx = TRENDS.map((t) => {
    const m = move(t);
    return `${t.slug} | ${t.name} | ${place(t.r27)} | ${m == null ? "new in 2027" : m > 0 ? "up " + m : m < 0 ? "down " + -m : "same place"} | ${t.line}`;
  }).join("\n");
  return `You are the assistant inside the Trends Atlas, a site that reads ${NS} published trend reports for 2027 and checks the 2026 forecasts against what happened. A reader gave you a brief or a question. Tell them what the 2027 trends mean for it.

Rules:
- Use only the TRENDS and EVIDENCE below. Do not add facts, companies, numbers or dates that are not in them.
- Every number you write must appear in an evidence line you cite.
- Cite 1 to 3 evidence ids (like E4) for every point and action.
- Choose trends by how much they matter to this brief, not by chart position. Include a trend from outside their sector if the evidence makes it relevant.
- Plain English for a busy business reader. No jargon, no hype, no em dashes. Speak to the reader as "you".
- If the evidence does not cover part of the brief, say so in "gap".

Reader's world: ${pack.lens || "not given"}
Brief or question:
"""
${q.slice(0, 6000)}
"""

TRENDS (slug | name | 2027 chart place | change since 2026 | one line):
${idx}

EVIDENCE (id | trend slug | source | line):
${pack.ev.map((e) => `${e.id} | ${e.slug} | ${e.pub} | ${e.claim}`).join("\n")}

Reply with only JSON in this shape:
{"headline":"one or two sentences that answer the brief directly, max 45 words","aware":[{"trend":"slug","point":"why this matters for this brief, max 50 words","cites":["E1"]}],"do":[{"action":"a concrete move for the next 90 days, max 30 words","trend":"slug","cites":["E2"]}],"gap":"what these reports do not tell them, max 35 words"}
Give 3 to 5 "aware" items and 2 or 3 "do" items.`;
}

export type Answer = {
  headline: string;
  aware: { trend: string; point: string; cites: string[] }[];
  do: { action: string; trend?: string; cites: string[] }[];
  gap?: string;
};

function resolveTrend(v: unknown, topSlugs: string[]): string | null {
  const raw = String(v ?? "").trim();
  if (!raw) return null;
  if (BY[raw]) return raw;
  const lower = raw.toLowerCase();
  if (BY[lower]) return lower;
  const norm = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (norm && BY[norm]) return norm;

  const byName = TRENDS.find((t) => t.name.toLowerCase() === lower || t.title.toLowerCase() === lower);
  if (byName) return byName.slug;

  const topSet = new Set(topSlugs);
  const topMatch = TRENDS.filter((t) => topSet.has(t.slug) && (t.slug.includes(norm) || norm.includes(t.slug) || t.name.toLowerCase().includes(lower)));
  if (topMatch.length === 1) return topMatch[0].slug;

  const anyMatch = TRENDS.filter((t) => (norm && (t.slug.includes(norm) || norm.includes(t.slug))) || t.name.toLowerCase().includes(lower));
  if (anyMatch.length === 1) return anyMatch[0].slug;
  return null;
}

/* Keep only what the evidence pack can back: known trends, known evidence ids, plain strings. */
export function cleanAnswer(raw: unknown, pack: ReturnType<typeof buildPack>): Answer | null {
  if (!raw || typeof raw !== "object") return null;
  let r = raw as Record<string, unknown>;
  for (const k of ["answer", "result", "data"]) {
    if (!r.headline && !r.aware && r[k] && typeof r[k] === "object") {
      r = r[k] as Record<string, unknown>;
      break;
    }
  }
  const ids = new Set(pack.ev.map((e) => e.id));
  const cites = (v: unknown) =>
    (Array.isArray(v) ? v : [])
      .map((x) => {
        const s = String(x).trim().replace(/^\[|\]$/g, "").toUpperCase();
        return /^\d+$/.test(s) ? `E${s}` : s;
      })
      .filter((x) => ids.has(x))
      .slice(0, 3);
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[–—]/g, ",").trim().slice(0, n) : "");
  const aware = (Array.isArray(r.aware) ? r.aware : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({
      slug: resolveTrend(x?.trend, pack.top),
      point: str(x?.point ?? x?.summary ?? x?.reason ?? x?.detail, 600),
      cites: cites(x?.cites),
    }))
    .filter((x): x is { slug: string; point: string; cites: string[] } => Boolean(x.slug && x.point))
    .slice(0, 5)
    .map((x) => ({ trend: x.slug, point: x.point, cites: x.cites }));
  const todo = (Array.isArray(r.do) ? r.do : [])
    .map((x) => x as Record<string, unknown>)
    .map((x) => ({
      action: str(x?.action ?? x?.move ?? x?.step, 400),
      trend: resolveTrend(x?.trend, pack.top) || undefined,
      cites: cites(x?.cites),
    }))
    .filter((x) => Boolean(x.action))
    .slice(0, 3);
  const headline = str(r.headline, 500);
  if (!headline || !aware.length) return null;
  return { headline, aware, do: todo, gap: str(r.gap, 400) || undefined };
}

function tryJson(candidate: string): unknown {
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  for (const s of [trimmed, trimmed.replace(/,\s*([}\]])/g, "$1")]) {
    try {
      const parsed = JSON.parse(s);
      if (parsed && typeof parsed === "object") return parsed;
    } catch { /* try next */ }
  }
  return null;
}

/* Read a JSON object out of a model reply: whole reply, fenced blocks, or balanced { ... } objects. */
export function parseJson(text: string): unknown {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const direct = tryJson(cleaned);
  if (direct) return direct;

  const fenceRe = /```(?:json)?\s*([\s\S]*?)```/gi;
  let fm: RegExpExecArray | null;
  while ((fm = fenceRe.exec(cleaned))) {
    const parsed = tryJson(fm[1]);
    if (parsed) return parsed;
  }

  // Scan balanced { ... } objects, preferring one containing "headline" or "aware"
  const objs: unknown[] = [];
  let depth = 0, start = -1, inStr = false, esc = false;
  for (let idx = 0; idx < cleaned.length; idx++) {
    const ch = cleaned[idx];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === "\"") inStr = false;
      continue;
    }
    if (ch === "\"") { inStr = true; continue; }
    if (ch === "{") { if (depth === 0) start = idx; depth++; }
    else if (ch === "}" && depth > 0) {
      depth--;
      if (depth === 0 && start !== -1) {
        const parsed = tryJson(cleaned.slice(start, idx + 1));
        if (parsed) {
          const rec = parsed as Record<string, unknown>;
          if (rec.headline || rec.aware) return parsed;
          objs.push(parsed);
        }
        start = -1;
      }
    }
  }
  return objs[0] ?? null;
}
