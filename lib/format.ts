import { TRENDS, type Force, type Trend } from "./data";

export const FORCE: Record<Force, string> = { tech: "Technology", world: "The world", people: "People" };
export const COL: Record<Force, string> = { tech: "var(--blue)", world: "var(--red)", people: "var(--yel)" };
/* What each colour stands for, in the words a newcomer needs. */
export const FORCE_WHAT: Record<Force, string> = {
  tech: "AI and what it runs on: agents, chips, robots, security and jobs.",
  world: "The economy, energy, climate and supply chains.",
  people: "How people live, shop, look after themselves and choose who to trust.",
};
export const GRADE: Record<string, [string, string]> = {
  Hit: ["g-hit", "Came true"],
  "Mostly hit": ["g-mostly", "Mostly came true"],
  Mixed: ["g-mixed", "Mixed"],
};
export const VLAB: Record<string, string> = {
  Hit: "Came true", Partial: "Partly", Miss: "Missed", Reversed: "Opposite happened", "Too early": "Too early",
};
export const ACCESS: Record<string, string> = { full: "Read in full", "public-summary": "Publisher summary", "press-coverage": "Press coverage" };

const count = (k: "r27" | "r26") =>
  TRENDS.reduce<Record<number, number>>((m, t) => {
    const v = t[k];
    if (v != null) m[v] = (m[v] || 0) + 1;
    return m;
  }, {});
const C27 = count("r27");
const C26 = count("r26");

export const ord = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
export const q27 = (n: number) => (C27[n] > 1 ? "=" : "") + n;
export const q26 = (n: number) => (C26[n] > 1 ? "=" : "") + n;
export const place = (n: number) => (C27[n] > 1 ? "joint " : "") + ord(n);
export const place26 = (n: number) => (C26[n] > 1 ? "joint " : "") + ord(n);
export const move = (t: Trend) => (t.r26 == null ? null : t.r26 - t.r27);
export const moveKind = (t: Trend) => {
  const m = move(t);
  return m == null ? "new" : m > 0 ? "up" : m < 0 ? "down" : "same";
};

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fdate = (d: string) => {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(d || "");
  return m ? (m[3] ? +m[3] + " " : "") + MON[+m[2] - 1] + " " + m[1] : "";
};
export const httpsOnly = (u?: string) => (u && u.startsWith("https://") ? u : "");
