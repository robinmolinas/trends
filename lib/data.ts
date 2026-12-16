import atlasJson from "@/data/atlas.json";
import atlas26Json from "@/data/atlas26.json";

export type Force = "tech" | "world" | "people";
export type Evidence = { pub: string; claim: string };
export type Trend = {
  slug: string; name: string; title: string; force: Force; status: string;
  r27: number; r26: number | null; v27: number; v26: number | null; n27: number;
  line: string; what: string; why: string; change: string; other: string;
  evidence: Evidence[]; img: string; imgL: string; alt: string;
};
export type ReportRow = { p: string; v: string; a: string };
export type Report = { slug: string; r26: number; verdict: string; said: string; happened: string; counts: Record<string, number>; rows: ReportRow[] };
export type Card = {
  trend: string; group: string; headline: string; changing: string; means: string; watch?: string;
  do: string; signal: string; pubs: string[]; watch_pubs: string[]; n_all: number; n_in: number;
};
export type Lens = { id: string; name: string; short: string; as?: string; n_src: number; intro: string; cards: Card[]; less: { trend: string; why: string }[] };
export type Source = { id: string; title: string; publisher: string; date: string; access?: string; voice?: string; url: string };
export type Share = { force: Force; a: number; b: number };

type Atlas = {
  trends: Trend[]; report: Report[]; money: { call: string; said: string; happened: string }[];
  surprises: string[]; lessons: [string, string][]; shifts: [string, string][]; sources: Source[];
  shares: Share[]; lenses: { industries: Lens[]; crafts: Lens[] }; newShare: number;
  tally: { k: string; n: number }[];
  credits: { trend: string; title: string; creator: string; license: string; license_url: string; page?: string }[];
};
export type Verdict = "Hit" | "Partial" | "Miss" | "Reversed" | "Too early" | "Unverifiable";
export type LeagueRep = {
  id: string; publisher: string; title: string; kind: string; expect: string; read: string; rank?: number; rank_adj?: number; adj: number | null;
  rows: { p: string; bold: boolean; a: string; v: Verdict }[]; n: number; score: number | null; bold: number; bold_hits: number;
  counts: Partial<Record<Verdict, number>>; urls: string[];
};
export type League = {
  min: number; ranked: LeagueRep[]; few: LeagueRep[]; none: LeagueRep[]; total: number; n: number; reports: number;
  bold: { n: number; score: number | null }; safe: { n: number; score: number | null };
  kinds: { k: string; label: string; reports: number; n: number; score: number }[];
};
type Atlas26 = { sources: Source[]; l26: Record<string, string[]>; l27: Record<string, string[]>; league: League | null };

const A = atlasJson as unknown as Atlas;
const A26 = atlas26Json as unknown as Atlas26;

const fix = (p: string) => (p.startsWith("/") ? p : "/" + p);
export const TRENDS: Trend[] = [...A.trends]
  .map((t) => ({ ...t, img: fix(t.img), imgL: fix(t.imgL) }))
  .sort((a, b) => a.r27 - b.r27 || b.v27 - a.v27);
export const BY: Record<string, Trend> = Object.fromEntries(TRENDS.map((t) => [t.slug, t]));
export const REPORT = A.report;
export const RP: Record<string, Report> = Object.fromEntries(A.report.map((r) => [r.slug, r]));
export const MONEY = A.money;
export const SURPRISES = A.surprises;
export const LESSONS = A.lessons;
export const SHIFTS = A.shifts;
export const SHARES = A.shares;
export const NEW_SHARE = A.newShare;
export const TALLY = A.tally;
export const CREDITS = A.credits;
export const INDUSTRIES = A.lenses.industries;
export const CRAFTS = A.lenses.crafts;
export const LI: Record<string, Lens> = Object.fromEntries(INDUSTRIES.map((l) => [l.id, l]));
export const LC: Record<string, Lens> = Object.fromEntries(CRAFTS.map((l) => [l.id, l]));
export const SOURCES27: Source[] = [...A.sources].sort((a, b) => a.publisher.localeCompare(b.publisher));
export const SOURCES26: Source[] = [...A26.sources].sort((a, b) => (a.publisher || a.title).localeCompare(b.publisher || b.title));
export const LINKS = { "2027": A26.l27, "2026": A26.l26 } as const;
export const LEAGUE = A26.league;
export const LEAGUE_BY: Record<string, LeagueRep> = Object.fromEntries(LEAGUE ? [...LEAGUE.ranked, ...LEAGUE.few].map((r) => [r.id, r]) : []);
export const NS = SOURCES27.length;
export const NS26 = SOURCES26.length;
export const NP = TALLY.reduce((s, v) => s + v.n, 0);
export const N_CONT = TRENDS.filter((t) => t.r26 != null).length;
export const N_NEW = TRENDS.length - N_CONT;
