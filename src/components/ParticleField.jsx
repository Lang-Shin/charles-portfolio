import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Neural-network particle field: drifting nodes, links between neighbours, signals that travel
 * along the links, and a cursor that pulls nearby nodes and links to them.
 *
 * One fixed full-viewport canvas that sits behind the page content and above the colour backdrop
 * (pointer-events: none, so it never blocks a click). Its colours are the backdrop's own: cyan,
 * violet and a little pink, so the particles read as part of the background glow.
 *
 * Cost: plain 2D canvas, no library. Node count scales with screen area (max 90), pixel ratio is
 * capped at 2, and the loop stops while the tab is hidden.
 */
const LINK = 150; // max link length in CSS px
const CURSOR = 180; // cursor reach
const MAX_PULSES = 6;

// [rgb, weight]. Cyan and violet match the backdrop glows.
const COLORS = [
  ["34,211,238", 5], // cyan
  ["167,139,250", 5], // violet
  ["125,180,252", 3], // blue
  ["244,114,182", 1], // pink
];
const TOTAL_WEIGHT = COLORS.reduce((s, [, w]) => s + w, 0);
const pickColor = () => {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const [c, w] of COLORS) {
    if ((r -= w) <= 0) return c;
  }
  return COLORS[0][0];
};

export default function ParticleField() {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let nodes = [];
    let pulses = [];
    let raf = 0;
    let running = false;
    const mouse = { x: -9999, y: -9999, on: false };

    const makeNode = () => {
      const r = 1.2 + Math.random() * 1.8;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r,
        c: pickColor(),
        glow: r > 2.4,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.max(28, Math.min(90, Math.round((w * h) / 16000)));
      while (nodes.length < target) nodes.push(makeNode());
      if (nodes.length > target) nodes.length = target;
      pulses = [];
    };

    const step = (animate) => {
      ctx.clearRect(0, 0, w, h);

      if (animate) {
        for (const n of nodes) {
          if (mouse.on) {
            const dx = mouse.x - n.x;
            const dy = mouse.y - n.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < CURSOR * CURSOR && d2 > 1) {
              const d = Math.sqrt(d2);
              const f = (1 - d / CURSOR) * 0.012;
              n.vx += (dx / d) * f;
              n.vy += (dy / d) * f;
            }
          }
          // Keep drift gentle.
          n.vx *= 0.995;
          n.vy *= 0.995;
          const sp = Math.hypot(n.vx, n.vy);
          if (sp < 0.08) {
            n.vx += (Math.random() - 0.5) * 0.02;
            n.vy += (Math.random() - 0.5) * 0.02;
          } else if (sp > 0.9) {
            n.vx *= 0.9;
            n.vy *= 0.9;
          }
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -20) n.x = w + 20;
          else if (n.x > w + 20) n.x = -20;
          if (n.y < -20) n.y = h + 20;
          else if (n.y > h + 20) n.y = -20;
        }
      }

      // Links, tinted with the colour of the node they start from
      const edges = [];
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > LINK * LINK) continue;
          const t = 1 - Math.sqrt(d2) / LINK;
          ctx.strokeStyle = `rgba(${a.c},${(t * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          edges.push([i, j]);
        }
      }

      // Cursor links
      if (mouse.on) {
        for (const n of nodes) {
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d > CURSOR) continue;
          ctx.strokeStyle = `rgba(34,211,238,${((1 - d / CURSOR) * 0.6).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      // Nodes (the larger ones carry a soft halo)
      for (const n of nodes) {
        if (n.glow) {
          const halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 7);
          halo.addColorStop(0, `rgba(${n.c},0.35)`);
          halo.addColorStop(1, `rgba(${n.c},0)`);
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${n.c},0.85)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Signals travelling along links
      if (animate) {
        if (pulses.length < MAX_PULSES && edges.length && Math.random() < 0.05) {
          const [a, b] = edges[Math.floor(Math.random() * edges.length)];
          pulses.push({ a, b, t: 0 });
        }
        pulses = pulses.filter((p) => {
          const a = nodes[p.a];
          const b = nodes[p.b];
          if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) > LINK) return false;
          p.t += 0.025;
          return p.t < 1;
        });
      }
      for (const p of pulses) {
        const a = nodes[p.a];
        const b = nodes[p.b];
        const x = a.x + (b.x - a.x) * p.t;
        const y = a.y + (b.y - a.y) * p.t;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 12);
        glow.addColorStop(0, "rgba(255,255,255,0.95)");
        glow.addColorStop(0.3, `rgba(${a.c},0.7)`);
        glow.addColorStop(1, `rgba(${a.c},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      step(true);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running || reduce) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.on = e.pointerType !== "touch";
    };
    const onLeave = () => {
      mouse.on = false;
    };
    const onVis = () => (document.hidden ? stop() : start());
    const onResize = () => {
      resize();
      if (reduce) step(false);
    };

    resize();
    if (reduce) {
      step(false); // one still frame, no motion
    } else {
      start();
    }

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: -1 }} />;
}
