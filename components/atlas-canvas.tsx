"use client";
import { useEffect, useRef } from "react";

type Force = "tech" | "world" | "people";

const FORCE_LIGHT: Record<Force, { rgb: string; hex: string }> = {
  tech: { rgb: "43, 76, 255", hex: "#2b4cff" },
  world: { rgb: "255, 74, 33", hex: "#ff4a21" },
  people: { rgb: "217, 154, 0", hex: "#d99a00" },
};

const FORCE_DARK: Record<Force, { rgb: string; hex: string }> = {
  tech: { rgb: "112, 137, 255", hex: "#7089ff" },
  world: { rgb: "255, 113, 77", hex: "#ff714d" },
  people: { rgb: "255, 196, 20", hex: "#ffc414" },
};

function isDarkTheme() {
  const dt = document.documentElement.dataset.theme;
  if (dt === "dark") return true;
  if (dt === "light") return false;
  return matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * Layered architectural background for the hero:
 * 1) Three slow-drifting wide color washes (.at-wash)
 * 2) DPR-aware Canvas 2D cartographic contour currents with tactile pointer deflection
 * 3) Subtle paper-grain overlay (.at-grain)
 */
export function AtlasCanvas() {
  const bgRef = useRef<HTMLDivElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const bg = bgRef.current;
    const wash = washRef.current;
    const cv = cvRef.current;
    const hero = bg?.parentElement;
    if (!bg || !wash || !cv || !hero) return;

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

    // Pointer physics state (smoothed with spring-like lerp)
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

    const evalCurveY = (
      i: number,
      count: number,
      nx: number,
      time: number
    ): number => {
      const normY = 0.08 + (i / Math.max(1, count - 1)) * 0.86 + Math.sin(i * 1.7) * 0.012;
      const baseY = normY * H;
      const amp1 = (10 + (i % 5) * 4.2) * (W < 640 ? 0.72 : 1);
      const amp2 = (4.5 + ((i * 3) % 4) * 2.8) * (W < 640 ? 0.72 : 1);
      const freq1 = 1.25 + (i % 4) * 0.36;
      const freq2 = 2.7 + (i % 3) * 0.62;
      const dir1 = i % 2 === 0 ? 1 : -1;
      const dir2 = i % 2 === 0 ? -1 : 1;
      const sp1 = dir1 * (0.00018 + (i % 5) * 0.000035);
      const sp2 = dir2 * (0.00011 + (i % 3) * 0.00003);
      const phase = i * 0.85;

      let y =
        baseY +
        Math.sin(nx * Math.PI * 2 * freq1 + time * sp1 + phase) * amp1 +
        Math.sin(nx * Math.PI * 2 * freq2 + time * sp2 + phase * 1.3) * amp2;

      if (curActive > 0.002) {
        const px = nx * W;
        const dx = px - curX;
        const dy = y - curY;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 48400) {
          // 220px radius Gaussian deflection, capped around 19px
          const falloff = Math.exp(-dist2 / (2 * 102 * 102));
          const push = (dy >= 0 ? 1 : -1) * 19 * falloff * curActive;
          y += push;
        }
      }
      return y;
    };

    const makeStroke = (rgb: string, baseAlpha: number) => {
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, `rgba(${rgb}, 0)`);
      g.addColorStop(0.14, `rgba(${rgb}, ${baseAlpha})`);
      g.addColorStop(0.36, `rgba(${rgb}, ${(baseAlpha * 0.52).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(${rgb}, ${(baseAlpha * 0.36).toFixed(3)})`);
      g.addColorStop(0.64, `rgba(${rgb}, ${(baseAlpha * 0.52).toFixed(3)})`);
      g.addColorStop(0.86, `rgba(${rgb}, ${baseAlpha})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      return g;
    };

    const drawFrame = (time: number) => {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);

      // Smooth pointer state
      curX += (targetX - curX) * 0.055;
      curY += (targetY - curY) * 0.055;
      curActive += (targetActive - curActive) * 0.055;

      // 1) Sparse architectural graticule (+) every ~96px
      const step = W < 640 ? 84 : 96;
      const offsetX = ((W % step) / 2) || step / 2;
      const offsetY = ((H % step) / 2) || step / 2;
      const baseTickRgb = dark ? "243, 243, 245" : "14, 14, 19";
      const glowTickRgb = dark ? "147, 164, 255" : "43, 76, 255";

      ctx.lineWidth = 1;
      for (let gx = offsetX; gx < W - 20; gx += step) {
        const edgeFade = Math.min(1, gx / (W * 0.14), (W - gx) / (W * 0.14));
        for (let gy = offsetY; gy < H - 20; gy += step) {
          let glow = 0;
          if (curActive > 0.004) {
            const dx = gx - curX;
            const dy = gy - curY;
            const d2 = dx * dx + dy * dy;
            if (d2 < 32400) {
              glow = Math.exp(-d2 / (2 * 76 * 76)) * curActive;
            }
          }
          const baseA = (dark ? 0.065 : 0.048) * edgeFade;
          if (glow > 0.04) {
            ctx.strokeStyle = `rgba(${glowTickRgb}, ${(baseA + glow * 0.17).toFixed(3)})`;
          } else {
            ctx.strokeStyle = `rgba(${baseTickRgb}, ${baseA.toFixed(3)})`;
          }
          const arm = glow > 0.25 ? 4 : 3;
          ctx.beginPath();
          ctx.moveTo(gx - arm, gy);
          ctx.lineTo(gx + arm, gy);
          ctx.moveTo(gx, gy - arm);
          ctx.lineTo(gx, gy + arm);
          ctx.stroke();
        }
      }

      // 2) Flowing cartographic contour currents
      const count = W < 640 ? 12 : 18;
      const sigForces = new Map<number, Force>([
        [Math.round(count * 0.22), "tech"],
        [Math.round(count * 0.5), "world"],
        [Math.round(count * 0.78), "people"],
      ]);

      const palette = dark ? FORCE_DARK : FORCE_LIGHT;
      const graphiteRgb = dark ? "243, 243, 245" : "14, 14, 19";
      const graphiteAlpha = dark ? 0.095 : 0.09;
      const graphiteStroke = makeStroke(graphiteRgb, graphiteAlpha);
      const samples = W < 640 ? 48 : 76;

      for (let i = 0; i < count; i++) {
        const force = sigForces.get(i);
        ctx.beginPath();
        for (let s = 0; s <= samples; s++) {
          const nx = s / samples;
          const x = nx * W;
          const y = evalCurveY(i, count, nx, time);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        if (force) {
          const col = palette[force];
          const forceAlpha = force === "tech" ? 0.36 : force === "world" ? 0.32 : 0.34;
          ctx.strokeStyle = makeStroke(col.rgb, forceAlpha);
          ctx.lineWidth = 1.35;
        } else {
          ctx.strokeStyle = graphiteStroke;
          ctx.lineWidth = 0.85;
        }
        ctx.stroke();

        // 3) Slow-gliding signal node along each signature current
        if (force && !reduceQuery.matches) {
          const nodeIdx = force === "tech" ? 0 : force === "world" ? 1 : 2;
          const speed = 0.000032 + nodeIdx * 0.000009;
          const progress = ((time * speed + nodeIdx * 0.33) % 1.12) - 0.06;
          if (progress > 0.03 && progress < 0.97) {
            const sx = progress * W;
            const sy = evalCurveY(i, count, progress, time);
            // Attenuate right behind center text so it stays calm
            const edgeFade = Math.min(1, progress / 0.14, (1 - progress) / 0.14);
            const centerDist = Math.abs(progress - 0.5);
            const centerFade = centerDist < 0.22 ? 0.48 + (centerDist / 0.22) * 0.52 : 1;
            const alpha = edgeFade * centerFade;

            const col = palette[force];
            const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, 13);
            halo.addColorStop(0, `rgba(${col.rgb}, ${(0.38 * alpha).toFixed(3)})`);
            halo.addColorStop(1, `rgba(${col.rgb}, 0)`);
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(sx, sy, 13, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = Math.min(0.88, 0.72 * alpha);
            ctx.fillStyle = col.hex;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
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
      wash.classList.toggle("off", !inView || document.hidden);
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
      <div className="at-wash" ref={washRef}>
        <i className="aw1" />
        <i className="aw2" />
        <i className="aw3" />
      </div>
      <canvas className="at-cv" ref={cvRef} />
      <div className="at-grain" />
    </div>
  );
}
