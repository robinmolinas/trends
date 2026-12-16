"use client";
import { useEffect, useRef } from "react";

interface PrismBand {
  lightRgb: string;
  darkRgb: string;
  lightPeak: number;
  darkPeak: number;
  cxBase: number;
  cxAmp1: number;
  cxSpeed1: number;
  cxAmp2: number;
  cxSpeed2: number;
  cxPhase: number;
  cyBase: number;
  cyAmp: number;
  cySpeed: number;
  sigmaX: number;
  bandH: number;
}

const BANDS: PrismBand[] = [
  {
    lightRgb: "43, 76, 255",
    darkRgb: "64, 102, 255",
    lightPeak: 0.21,
    darkPeak: 0.30,
    cxBase: 0.28,
    cxAmp1: 0.22,
    cxSpeed1: 0.00018,
    cxAmp2: 0.07,
    cxSpeed2: 0.00009,
    cxPhase: 0.0,
    cyBase: 0.42,
    cyAmp: 0.16,
    cySpeed: 0.00021,
    sigmaX: 0.27,
    bandH: 0.74,
  },
  {
    lightRgb: "255, 74, 33",
    darkRgb: "255, 86, 46",
    lightPeak: 0.16,
    darkPeak: 0.22,
    cxBase: 0.72,
    cxAmp1: 0.21,
    cxSpeed1: 0.00014,
    cxAmp2: 0.06,
    cxSpeed2: 0.00011,
    cxPhase: 1.4,
    cyBase: 0.48,
    cyAmp: 0.18,
    cySpeed: 0.00017,
    sigmaX: 0.24,
    bandH: 0.70,
  },
  {
    lightRgb: "255, 190, 20",
    darkRgb: "255, 196, 20",
    lightPeak: 0.22,
    darkPeak: 0.18,
    cxBase: 0.50,
    cxAmp1: 0.27,
    cxSpeed1: 0.00021,
    cxAmp2: 0.08,
    cxSpeed2: 0.00013,
    cxPhase: 2.8,
    cyBase: 0.56,
    cyAmp: 0.15,
    cySpeed: 0.00019,
    sigmaX: 0.26,
    bandH: 0.72,
  },
];

function isDarkTheme() {
  const dt = document.documentElement.dataset.theme;
  if (dt === "dark") return true;
  if (dt === "light") return false;
  return matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Fluted Architectural Glass Prism background for the hero:
 * Vertical optical glass flutes refracting three slow-drifting Bauhaus color
 * columns (Klein Blue, Vermilion, Ochre Gold) with damped cursor light refraction.
 */
export function AtlasCanvas() {
  const bgRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const bg = bgRef.current;
    const cv = cvRef.current;
    const hero = bg?.parentElement;
    if (!bg || !cv || !hero) return;

    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduceQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const schemeQuery = matchMedia("(prefers-color-scheme: dark)");

    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let inView = true;
    let running = false;
    let dark = isDarkTheme();

    // Smooth damped cursor tracking for optical refraction
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let targetActive = 0;
    let curActive = 0;

    const resize = () => {
      const rect = bg.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (time: number) => {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);

      curX += (targetX - curX) * 0.065;
      curY += (targetY - curY) * 0.065;
      curActive += (targetActive - curActive) * 0.065;

      const fw = W < 640 ? 34 : 52;
      const cols = Math.ceil(W / fw);
      const ptrYNorm = Math.min(0.88, Math.max(0.12, curY / H));

      // Precompute drifting band centers for this frame
      const bandCenters = BANDS.map((b) => ({
        cx:
          b.cxBase +
          Math.sin(time * b.cxSpeed1 + b.cxPhase) * b.cxAmp1 +
          Math.cos(time * b.cxSpeed2 + b.cxPhase * 0.7) * b.cxAmp2,
        rgb: dark ? b.darkRgb : b.lightRgb,
        peak: dark ? b.darkPeak : b.lightPeak,
      }));

      for (let k = 0; k < cols; k++) {
        const x = k * fw;
        const fx = x + fw * 0.5;
        const nx = fx / W;

        // Per-flute optical refraction step so adjacent glass reeds step cleanly
        const refract = Math.sin(k * 1.15 + time * 0.0004) * 0.014;
        const distCenter = Math.abs(nx - 0.5) * 2;
        const centerCalm = 0.62 + 0.38 * Math.pow(distCenter, 1.15);
        const edgeFade = Math.min(1, nx / 0.08, (1 - nx) / 0.08);

        let swell = 0;
        if (curActive > 0.002) {
          const dx = fx - curX;
          const d2 = dx * dx;
          if (d2 < 64800) {
            swell = Math.exp(-d2 / (2 * 120 * 120)) * curActive;
          }
        }

        // 1) Refracted prismatic color columns inside each glass flute
        for (let bIdx = 0; bIdx < BANDS.length; bIdx++) {
          const b = BANDS[bIdx];
          const bc = bandCenters[bIdx];
          const dnx = nx + refract - bc.cx;
          const hWeight = Math.exp(-(dnx * dnx) / (2 * b.sigmaX * b.sigmaX));
          const alpha = bc.peak * hWeight * centerCalm * edgeFade * (1 + swell * 0.32);

          if (alpha < 0.003) continue;

          let cyNorm =
            b.cyBase +
            Math.sin(nx * 4.2 + time * b.cySpeed + bIdx * 1.7) * b.cyAmp;
          if (swell > 0.01) {
            cyNorm += (ptrYNorm - cyNorm) * 0.24 * swell;
          }

          const topY = (cyNorm - b.bandH * 0.55) * H;
          const botY = (cyNorm + b.bandH * 0.55) * H;
          const vg = ctx.createLinearGradient(0, topY, 0, botY);
          vg.addColorStop(0, `rgba(${bc.rgb}, 0)`);
          vg.addColorStop(0.42, `rgba(${bc.rgb}, ${alpha.toFixed(3)})`);
          vg.addColorStop(0.58, `rgba(${bc.rgb}, ${alpha.toFixed(3)})`);
          vg.addColorStop(1, `rgba(${bc.rgb}, 0)`);

          ctx.fillStyle = vg;
          ctx.fillRect(x, 0, fw + 0.6, H);
        }

        // 2) Cylindrical fluted glass specular edge & shadow trough
        const sheen = ctx.createLinearGradient(x, 0, x + fw, 0);
        if (dark) {
          const rim = (0.075 + swell * 0.085) * edgeFade;
          const mid = (0.018 + swell * 0.025) * edgeFade;
          sheen.addColorStop(0, `rgba(255, 255, 255, ${rim.toFixed(3)})`);
          sheen.addColorStop(0.14, `rgba(255, 255, 255, ${mid.toFixed(3)})`);
          sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
          sheen.addColorStop(0.88, `rgba(0, 0, 0, ${(0.16 * edgeFade).toFixed(3)})`);
          sheen.addColorStop(1, `rgba(0, 0, 0, ${(0.28 * edgeFade).toFixed(3)})`);
        } else {
          const rim = (0.48 + swell * 0.26) * edgeFade;
          const mid = (0.14 + swell * 0.10) * edgeFade;
          sheen.addColorStop(0, `rgba(255, 255, 255, ${rim.toFixed(3)})`);
          sheen.addColorStop(0.13, `rgba(255, 255, 255, ${mid.toFixed(3)})`);
          sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
          sheen.addColorStop(0.88, `rgba(14, 14, 19, ${(0.028 * edgeFade).toFixed(3)})`);
          sheen.addColorStop(1, `rgba(14, 14, 19, ${(0.052 * edgeFade).toFixed(3)})`);
        }
        ctx.fillStyle = sheen;
        ctx.fillRect(x, 0, fw, H);
      }
    };

    const startTime = performance.now();
    const loop = (now: number) => {
      if (!running) return;
      drawFrame(now - startTime);
      raf = requestAnimationFrame(loop);
    };

    const syncRunState = () => {
      const shouldRun = inView && !document.hidden && !reduceQuery.matches;
      if (shouldRun && !running) {
        running = true;
        raf = requestAnimationFrame(loop);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
        if (reduceQuery.matches) drawFrame(0);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = bg.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      targetActive = 1;
    };

    const onLeave = () => {
      targetActive = 0;
    };

    const onThemeChange = () => {
      dark = isDarkTheme();
      if (!running) drawFrame(0);
    };

    resize();
    drawFrame(0);

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) drawFrame(0);
    });
    ro.observe(bg);

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncRunState();
      },
      { threshold: 0.01 }
    );
    io.observe(hero);

    const mo = new MutationObserver(onThemeChange);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    schemeQuery.addEventListener("change", onThemeChange);
    reduceQuery.addEventListener("change", syncRunState);
    document.addEventListener("visibilitychange", syncRunState);
    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave);

    syncRunState();

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      schemeQuery.removeEventListener("change", onThemeChange);
      reduceQuery.removeEventListener("change", syncRunState);
      document.removeEventListener("visibilitychange", syncRunState);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div className="at-bg" ref={bgRef} aria-hidden="true">
      <canvas className="at-cv" ref={cvRef} />
      <div className="at-grain" />
    </div>
  );
}
