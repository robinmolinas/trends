"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Progressive site-wide motion runtime:
 * 1) SSR-safe scroll reveal observer for [data-reveal] and [data-bars]
 * 2) Delegated mouse spotlight tracker for .spot and .tile .chroma cards
 */
export function MotionRuntime() {
  const pathname = usePathname();

  // Scroll-reveal and data-bar expansion observer (runs per route change)
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const revealed = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const bars = Array.from(document.querySelectorAll<HTMLElement>("[data-bars]"));
    const vh = window.innerHeight || 800;

    const pendingReveals: HTMLElement[] = [];
    for (const el of revealed) {
      el.classList.remove("rv-in");
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96) {
        el.classList.remove("rv-wait");
      } else {
        el.classList.add("rv-wait");
        pendingReveals.push(el);
      }
    }

    const pendingBars: HTMLElement[] = [];
    for (const el of bars) {
      el.classList.remove("bar-in");
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96) {
        el.classList.remove("bar-wait");
      } else {
        el.classList.add("bar-wait");
        pendingBars.push(el);
      }
    }

    if (!pendingReveals.length && !pendingBars.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const el = en.target as HTMLElement;
          if (el.hasAttribute("data-reveal")) {
            el.classList.remove("rv-wait");
            el.classList.add("rv-in");
          }
          if (el.hasAttribute("data-bars")) {
            el.classList.remove("bar-wait");
            el.classList.add("bar-in");
          }
          io.unobserve(el);
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -28px 0px" }
    );

    for (const el of pendingReveals) io.observe(el);
    for (const el of pendingBars) io.observe(el);

    return () => {
      io.disconnect();
      for (const el of pendingReveals) el.classList.remove("rv-wait");
      for (const el of pendingBars) el.classList.remove("bar-wait");
    };
  }, [pathname]);

  // Delegated pointer spotlight tracker for .spot and .chroma surfaces
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const spot = target.closest<HTMLElement>(".spot");
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        spot.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      }

      const tile = target.closest<HTMLElement>(".tile");
      const chroma = tile?.querySelector<HTMLElement>(".chroma");
      if (chroma) {
        const r = chroma.getBoundingClientRect();
        chroma.style.setProperty("--mx", `${(e.clientX - r.left).toFixed(1)}px`);
        chroma.style.setProperty("--my", `${(e.clientY - r.top).toFixed(1)}px`);
      }
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  return null;
}

/**
 * Thin hairline reading progress indicator pinned to the bottom edge of the header bar.
 */
export function ScrollProgress() {
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = barRef.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="sprog" aria-hidden="true">
      <span ref={barRef} />
    </div>
  );
}
