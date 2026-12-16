"use client";
import { useSyncExternalStore } from "react";
import { LC, LI, type Lens } from "./data";

/* The reader's lens (industry, role), kept in localStorage and shared by every page. */
const KEY = "atlas-lens";
type Pair = [string, string];
let cache: Pair | null = null;
const subs = new Set<() => void>();

const read = (): Pair => {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    if (Array.isArray(v)) cache = [LI[v[0]] ? v[0] : "", LC[v[1]] ? v[1] : ""];
  } catch { /* storage blocked */ }
  return (cache ||= ["", ""]);
};
const EMPTY: Pair = ["", ""];

export function setLens(ind: string, craft: string) {
  cache = [LI[ind] ? ind : "", LC[craft] ? craft : ""];
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage blocked */ }
  subs.forEach((f) => f());
}

export function useLens(): [Lens | undefined, Lens | undefined, Pair] {
  const p = useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    read,
    () => EMPTY,
  );
  return [LI[p[0]], LC[p[1]], p];
}

export const lensName = (i?: Lens, c?: Lens) => (i && c ? `${i.short}, as ${c.as}` : i ? i.short : c ? (c.as as string) : "");
export const lensPath = (ind: string, craft: string) => (ind ? `/for/${ind}${craft ? "/" + craft : ""}` : craft ? `/as/${craft}` : "/");
