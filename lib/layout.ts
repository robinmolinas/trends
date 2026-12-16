/* Bubble layout: radius by share, three force clusters, simple collision passes. Deterministic. */
import { TRENDS, type Force } from "./data";

export type Bubble = { s: string; f: Force; r: number; x: number; y: number; v: number };
const ORDER: Force[] = ["tech", "world", "people"];

export function layout(W: number, H: number, yr: "2026" | "2027", scale = 1, wide = false): Record<string, Bubble> {
  const items = TRENDS.filter((t) => yr === "2027" || t.r26 != null).map((t) => ({ t, v: (yr === "2027" ? t.v27 : t.v26) as number }));
  const narrow = W < 640 && !wide, tot = items.reduce((s, x) => s + x.v, 0), k = Math.sqrt((W * H * 0.34) / (Math.PI * tot)) * scale;
  const cx = (f: Force) => (narrow ? W / 2 : W * (0.2 + 0.3 * ORDER.indexOf(f)));
  const cy = (f: Force) => (narrow ? H * (0.17 + 0.33 * ORDER.indexOf(f)) : H * 0.54);
  const P: Bubble[] = items.map((x, i) => {
    const a = i * 2.4, rr = 8 + i * 2;
    return { s: x.t.slug, f: x.t.force, r: Math.max(k * Math.sqrt(x.v), narrow ? 8 : 10), x: cx(x.t.force) + Math.cos(a) * rr, y: cy(x.t.force) + Math.sin(a) * rr, v: x.v };
  });
  for (let it = 0; it < 320; it++) {
    for (const p of P) { p.x += (cx(p.f) - p.x) * 0.02; p.y += (cy(p.f) - p.y) * 0.02; }
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
      const p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, min = p.r + q.r + 3;
      if (d < min) { const o = (min - d) / 2, ux = dx / d, uy = dy / d; p.x -= ux * o; p.y -= uy * o; q.x += ux * o; q.y += uy * o; }
    }
    for (const p of P) { p.x = Math.min(W - p.r, Math.max(p.r, p.x)); p.y = Math.min(H - p.r, Math.max(p.r + (narrow ? 0 : 30), p.y)); }
  }
  return Object.fromEntries(P.map((p) => [p.s, p]));
}

/* Both years laid out together, shifted up to the content and cropped to its height. */
export function fitMap(W: number) {
  const H0 = W < 640 ? Math.round(W * 2.1) : Math.round(Math.min(W * 0.72, 720)), narrow = W < 640;
  const L = { "2027": layout(W, H0, "2027"), "2026": layout(W, H0, "2026") };
  const all = [...Object.values(L["2027"]), ...Object.values(L["2026"])];
  const top = Math.min(...all.map((p) => p.y - p.r)), bot = Math.max(...all.map((p) => p.y + p.r)), off = top - (narrow ? 8 : 46);
  for (const m of Object.values(L)) for (const p of Object.values(m)) p.y -= off;
  return { W, H: Math.ceil(bot - off + 12), L };
}

export function wrapName(s: string, r: number, fs: number) {
  const max = Math.max(4, Math.floor((r * 1.85) / (fs * 0.56))), L: string[] = [];
  let cur = "";
  for (const x of s.split(" ")) { if ((cur + " " + x).trim().length > max && cur) { L.push(cur); cur = x; } else cur = (cur + " " + x).trim(); }
  if (cur) L.push(cur);
  return L.length <= 4 ? L : null;
}
