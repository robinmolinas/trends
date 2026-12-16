"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScrollProgress } from "./motion";
import { Icon } from "./ui";

const NAV: [string, string, (p: string) => boolean][] = [
  ["/", "For you", (p) => p === "/" || p.startsWith("/for") || p.startsWith("/as/") || p === "/ask"],
  ["/2027", "2027", (p) => p === "/2027" || p.startsWith("/trends/")],
  ["/2026", "2026", (p) => p === "/2026"],
  ["/map", "Map", (p) => p.startsWith("/map")],
  ["/sources", "Sources", (p) => p === "/sources"],
];

function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const dt = document.documentElement.dataset.theme;
    setDark(dt ? dt === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  }, []);

  const toggle = () => {
    const current =
      document.documentElement.dataset.theme === "dark" ||
      (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
    const next = current ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("atlas-theme", next);
    } catch {
      /* storage blocked */
    }
    setDark(next === "dark");
  };

  return (
    <button
      type="button"
      className="theme-btn"
      onClick={toggle}
      aria-label={dark === null ? "Toggle color theme" : dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark === null ? "Toggle color theme" : dark ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="i-sun" aria-hidden="true"><Icon.sun /></span>
      <span className="i-moon" aria-hidden="true"><Icon.moon /></span>
    </button>
  );
}

export function Bar() {
  const p = usePathname() || "/";
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const syncPill = useCallback(() => {
    const nav = navRef.current;
    const pill = pillRef.current;
    const cur = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !pill) return;
    if (cur && cur.offsetWidth) {
      pill.style.left = `${cur.offsetLeft}px`;
      pill.style.width = `${cur.offsetWidth}px`;
      pill.style.opacity = "1";
    } else {
      pill.style.opacity = "0";
    }
  }, []);

  useLayoutEffect(syncPill, [p, syncPill]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const ro = new ResizeObserver(syncPill);
    ro.observe(nav);
    window.addEventListener("resize", syncPill, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncPill);
    };
  }, [syncPill]);

  return (
    <header className={"bar" + (scrolled ? " scrolled" : "")}>
      <div className="wrap">
        <Link className="mark" href="/" aria-label="Trends Atlas, home">
          <i aria-hidden="true"><b style={{ background: "var(--blue)" }} /><b style={{ background: "var(--red)" }} /><b style={{ background: "var(--yel)" }} /></i>
          Trends Atlas
        </Link>
        <nav className="nav" aria-label="Sections" ref={navRef}>
          <span className="nav-pill" ref={pillRef} aria-hidden="true" />
          {NAV.map(([href, label, on]) => (
            <Link key={href} href={href} aria-current={on(p) ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
      <ScrollProgress />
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
