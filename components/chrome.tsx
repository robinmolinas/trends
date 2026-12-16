"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV: [string, string, (p: string) => boolean][] = [
  ["/", "For you", (p) => p === "/" || p.startsWith("/for") || p.startsWith("/as/") || p === "/ask"],
  ["/2027", "2027", (p) => p === "/2027" || p.startsWith("/trends/")],
  ["/2026", "2026", (p) => p === "/2026"],
  ["/map", "Map", (p) => p.startsWith("/map")],
  ["/sources", "Sources", (p) => p === "/sources"],
];

export function Bar() {
  const p = usePathname() || "/";
  return (
    <header className="bar">
      <div className="wrap">
        <Link className="mark" href="/" aria-label="Trends Atlas, home">
          <i aria-hidden="true"><b style={{ background: "var(--blue)" }} /><b style={{ background: "var(--red)" }} /><b style={{ background: "var(--yel)" }} /></i>
          Trends Atlas
        </Link>
        <nav className="nav" aria-label="Sections">
          {NAV.map(([href, label, on]) => (
            <Link key={href} href={href} aria-current={on(p) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export const toast = (msg: string) => window.dispatchEvent(new CustomEvent("atlas-toast", { detail: msg }));

export function Toast() {
  const [msg, setMsg] = useState("");
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const f = (e: Event) => { setMsg((e as CustomEvent<string>).detail); setOn(true); clearTimeout(t); t = setTimeout(() => setOn(false), 1800); };
    window.addEventListener("atlas-toast", f);
    return () => { window.removeEventListener("atlas-toast", f); clearTimeout(t); };
  }, []);
  return <div className={"toast" + (on ? " on" : "")} role="status" aria-live="polite">{msg}</div>;
}

export async function copyText(s: string, ok: string) {
  try { await navigator.clipboard.writeText(s); toast(ok); } catch { toast("Copy is blocked here. Select the text on the page instead."); }
}
