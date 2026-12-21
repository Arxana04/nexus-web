import { useEffect, useRef } from "react";

/*
 * A calm, bright starfield: three parallax depths that drift with the pointer,
 * gentle twinkle, and now and then a satellite crossing the sky with a blinking
 * beacon. Pauses offscreen and draws a single still frame for reduced motion.
 */
export default function Starfield({
  hostRef,
  density = 1,
  showSatellite = true,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = hostRef?.current ?? canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars = [];
    let raf = 0;
    let visible = true;
    let disposed = false;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let sat = null;
    let nextSat = performance.now() + 2500;

    function seed() {
      const count = Math.round(((w * h) / 4200) * density);
      stars = Array.from({ length: count }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.25 + depth * depth * 1.35,
          depth,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 1.6,
          hue: Math.random() < 0.06 ? 210 : Math.random() < 0.06 ? 265 : 0,
        };
      });
    }

    function resize() {
      const b = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = b.width;
      h = b.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduced.matches) frame(0);
    }

    function spawnSatellite(now) {
      const fromLeft = Math.random() < 0.5;
      const y0 = h * (0.08 + Math.random() * 0.35);
      sat = {
        x: fromLeft ? -40 : w + 40,
        y: y0,
        vx: (fromLeft ? 1 : -1) * (w / 9),
        vy: h * (0.01 + Math.random() * 0.03),
        born: now,
        trail: [],
      };
    }

    function frame(now) {
      const t = now / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const px = s.x + pointer.x * (4 + s.depth * 22);
        const py = s.y + pointer.y * (3 + s.depth * 16);
        const x = ((px % w) + w) % w;
        const y = ((py % h) + h) % h;
        const tw = reduced.matches
          ? 0.75
          : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        const a = (0.25 + s.depth * 0.75) * tw;
        ctx.fillStyle = s.hue
          ? `hsla(${s.hue}, 60%, 82%, ${a})`
          : `rgba(240, 240, 245, ${a})`;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.r > 1.25 && tw > 0.85) {
          ctx.strokeStyle = `rgba(200, 225, 255, ${(tw - 0.85) * 1.6})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(x - s.r * 4, y);
          ctx.lineTo(x + s.r * 4, y);
          ctx.moveTo(x, y - s.r * 4);
          ctx.lineTo(x, y + s.r * 4);
          ctx.stroke();
        }
      }

      if (reduced.matches) return;
      if (showSatellite && !sat && now > nextSat) spawnSatellite(now);
      if (sat) {
        const dt = Math.min(0.05, (now - (sat.last || now)) / 1000);
        sat.last = now;
        sat.x += sat.vx * dt;
        sat.y += sat.vy * dt;
        sat.trail.push([sat.x, sat.y]);
        if (sat.trail.length > 60) sat.trail.shift();
        ctx.lineWidth = 1;
        for (let i = 1; i < sat.trail.length; i += 2) {
          const a = (i / sat.trail.length) * 0.35;
          ctx.strokeStyle = `rgba(220, 225, 235, ${a})`;
          ctx.beginPath();
          ctx.moveTo(...sat.trail[i - 1]);
          ctx.lineTo(...sat.trail[i]);
          ctx.stroke();
        }
        const blink = Math.sin(now / 140) > 0.6 ? 1 : 0.45;
        ctx.fillStyle = `rgba(245, 245, 250, ${blink})`;
        ctx.beginPath();
        ctx.arc(sat.x, sat.y, 1.6, 0, Math.PI * 2);
        ctx.fill();
        if (sat.x < -80 || sat.x > w + 80) {
          sat = null;
          nextSat = now + 9000 + Math.random() * 9000;
        }
      }
    }

    function loop(now) {
      raf = 0;
      if (disposed || !visible || document.hidden) return;
      frame(now);
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (!raf && !disposed && !reduced.matches)
        raf = requestAnimationFrame(loop);
    }

    function onMove(e) {
      const b = host.getBoundingClientRect();
      pointer.tx = (e.clientX - b.left) / b.width - 0.5;
      pointer.ty = (e.clientY - b.top) / b.height - 0.5;
    }

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(host);
    const onVis = () => !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);
    host.addEventListener("pointermove", onMove);
    resize();
    start();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove);
    };
  }, [hostRef, density, showSatellite]);

  return <canvas ref={ref} className="nx-stars" aria-hidden="true" />;
}
