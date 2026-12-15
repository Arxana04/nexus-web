import { useEffect, useRef, useState } from "react";
import { LAND_BITS, LAND_H, LAND_W } from "../lib/landmask.js";
import { MUJ } from "../data.js";

const API = "https://api.wheretheiss.at/v1/satellites/25544";
const EARTH_KM = 6371;
const D2R = Math.PI / 180;

const landBits = Uint8Array.from(atob(LAND_BITS), (c) => c.charCodeAt(0));
const isLandCell = (x, y) => {
  const i = y * LAND_W + x;
  return (landBits[i >> 3] >> (i & 7)) & 1;
};
const landPoints = [];
for (let y = 0; y < LAND_H; y++)
  for (let x = 0; x < LAND_W; x++)
    if (isLandCell(x, y))
      landPoints.push([
        90 - (y + 0.5) * (180 / LAND_H),
        -180 + (x + 0.5) * (360 / LAND_W),
      ]);

function overLand(lat, lon) {
  const x = Math.min(
    LAND_W - 1,
    Math.max(0, Math.floor(((lon + 180) / 360) * LAND_W)),
  );
  const y = Math.min(
    LAND_H - 1,
    Math.max(0, Math.floor(((90 - lat) / 180) * LAND_H)),
  );
  return Boolean(isLandCell(x, y));
}

function ecef(lat, lon, alt = 0) {
  const r = EARTH_KM + alt;
  return [
    r * Math.cos(lat * D2R) * Math.cos(lon * D2R),
    r * Math.cos(lat * D2R) * Math.sin(lon * D2R),
    r * Math.sin(lat * D2R),
  ];
}

function slantRange(a, b) {
  const p = ecef(a.lat, a.lon, a.alt || 0);
  const q = ecef(b.lat, b.lon, b.alt || 0);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** Great-circle interpolation between two lat/lon points. */
function slerp(a, b, t) {
  const p = ecef(a[0], a[1]);
  const q = ecef(b[0], b[1]);
  const dot = (p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / (EARTH_KM * EARTH_KM);
  const w = Math.acos(Math.min(1, Math.max(-1, dot)));
  if (w < 1e-6) return a;
  const s = Math.sin(w);
  const k1 = Math.sin((1 - t) * w) / s;
  const k2 = Math.sin(t * w) / s;
  const v = [
    p[0] * k1 + q[0] * k2,
    p[1] * k1 + q[1] * k2,
    p[2] * k1 + q[2] * k2,
  ];
  const r = Math.hypot(...v);
  return [Math.asin(v[2] / r) / D2R, Math.atan2(v[1], v[0]) / D2R];
}

const fmt = (n, d = 2) =>
  n.toLocaleString("en-IN", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

export default function GroundStation() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const data = useRef({ iss: null, track: [] });
  const [iss, setIss] = useState(null);
  const [status, setStatus] = useState("acquiring");

  // Telemetry polling, only while the section is on screen.
  useEffect(() => {
    const wrap = wrapRef.current;
    let visible = false;
    let timer = 0;
    let trackAt = 0;
    let alive = true;
    const ctrl = new AbortController();

    async function poll() {
      clearTimeout(timer);
      if (!alive || !visible || document.hidden) return;
      try {
        const now = Math.floor(Date.now() / 1000);
        if (now - trackAt > 120) {
          const stamps = Array.from(
            { length: 10 },
            (_, i) => now - 2400 + i * 600,
          );
          const r = await fetch(
            `${API}/positions?timestamps=${stamps.join(",")}&units=kilometers`,
            { signal: ctrl.signal },
          );
          if (r.ok) {
            data.current.track = (await r.json()).map((p) => [
              p.latitude,
              p.longitude,
            ]);
            trackAt = now;
          }
        }
        const r = await fetch(`${API}?units=kilometers`, {
          signal: ctrl.signal,
        });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        const next = {
          lat: j.latitude,
          lon: j.longitude,
          alt: j.altitude,
          vel: j.velocity,
          vis: j.visibility,
          ts: j.timestamp,
        };
        data.current.iss = next;
        if (alive) {
          setIss(next);
          setStatus("live");
        }
      } catch (e) {
        if (e.name === "AbortError") return;
        if (alive) setStatus("lost");
      }
      timer = setTimeout(poll, 5000);
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) poll();
      else clearTimeout(timer);
    });
    io.observe(wrap);
    const onVis = () => !document.hidden && visible && poll();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      ctrl.abort();
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Globe rendering.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let size = 0;
    let dpr = 1;
    let raf = 0;
    let visible = false;
    const view = { lon: MUJ.lon - 30, lat: 18 };
    let drag = null;
    let manualUntil = 0;

    function resize() {
      const b = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = b.width;
      canvas.width = Math.round(b.width * dpr);
      canvas.height = Math.round(b.width * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }

    function project(lat, lon, R, cx, cy) {
      const phi = lat * D2R;
      const lam = (lon - view.lon) * D2R;
      const phi0 = view.lat * D2R;
      const cosc =
        Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
      const x = R * Math.cos(phi) * Math.sin(lam);
      const y =
        R *
        (Math.cos(phi0) * Math.sin(phi) -
          Math.sin(phi0) * Math.cos(phi) * Math.cos(lam));
      return [cx + x, cy - y, cosc];
    }

    function draw(now) {
      const { iss: s, track } = data.current;
      if (!drag && now > manualUntil && s && !reduced.matches) {
        const tl = s.lon - 25;
        let d = ((tl - view.lon + 540) % 360) - 180;
        view.lon += d * 0.02;
        view.lat +=
          (Math.max(-35, Math.min(35, s.lat * 0.6 + 8)) - view.lat) * 0.02;
      } else if (!drag && now > manualUntil && !reduced.matches) {
        view.lon += 0.04;
      }
      const c = size / 2;
      const R = size * 0.42;
      ctx.clearRect(0, 0, size, size);

      const glow = ctx.createRadialGradient(c, c, R * 0.85, c, c, R * 1.22);
      glow.addColorStop(0, "rgba(60,160,255,0.0)");
      glow.addColorStop(0.35, "rgba(60,170,255,0.22)");
      glow.addColorStop(1, "rgba(60,170,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      const body = ctx.createRadialGradient(
        c - R * 0.35,
        c - R * 0.4,
        R * 0.1,
        c,
        c,
        R,
      );
      body.addColorStop(0, "#16264a");
      body.addColorStop(1, "#070c1a");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,190,255,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Graticule
      ctx.strokeStyle = "rgba(120,170,255,0.10)";
      ctx.lineWidth = 0.75;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lon = -180; lon <= 180; lon += 4) {
          const [x, y, v] = project(lat, lon, R, c, c);
          if (v > 0) {
            pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lat = -90; lat <= 90; lat += 4) {
          const [x, y, v] = project(lat, lon, R, c, c);
          if (v > 0) {
            pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      }

      // Land
      const dot = Math.max(0.9, size / 420);
      for (const [lat, lon] of landPoints) {
        const [x, y, v] = project(lat, lon, R, c, c);
        if (v <= 0.02) continue;
        ctx.fillStyle = `rgba(170, 215, 255, ${0.18 + v * 0.62})`;
        ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
      }

      // Ground track
      if (track.length > 1) {
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1.2;
        for (let i = 1; i < track.length; i++) {
          const past = i <= 4;
          ctx.strokeStyle = past
            ? "rgba(120,200,255,0.35)"
            : "rgba(120,220,255,0.8)";
          ctx.beginPath();
          let pen = false;
          for (let t = 0; t <= 1.0001; t += 0.05) {
            const [la, lo] = slerp(track[i - 1], track[i], t);
            const [x, y, v] = project(la, lo, R, c, c);
            if (v > 0) {
              pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
              pen = true;
            } else pen = false;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      const pulse = reduced.matches ? 0.5 : (now / 1600) % 1;
      const [mx, my, mv] = project(MUJ.lat, MUJ.lon, R, c, c);
      let ix, iy, iv;
      if (s)
        [ix, iy, iv] = project(s.lat, s.lon, R * (1 + s.alt / EARTH_KM), c, c);

      // Link line
      if (s && mv > 0 && iv > -0.2) {
        const grad = ctx.createLinearGradient(mx, my, ix, iy);
        grad.addColorStop(0, "rgba(60,200,255,0.9)");
        grad.addColorStop(1, "rgba(255,255,255,0.15)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(ix, iy);
        ctx.stroke();
      }

      ctx.font = `500 ${Math.max(10, size / 52)}px "JetBrains Mono Variable", monospace`;
      if (mv > 0) {
        ctx.strokeStyle = `rgba(60,200,255,${1 - pulse})`;
        ctx.beginPath();
        ctx.arc(mx, my, 4 + pulse * 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#3cc8ff";
        ctx.beginPath();
        ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(210,235,255,0.9)";
        ctx.fillText(MUJ.label.toUpperCase(), mx + 10, my + 4);
      }
      if (s && iv > -0.25) {
        ctx.fillStyle = "#fff";
        ctx.save();
        ctx.translate(ix, iy);
        ctx.fillRect(-2.5, -2.5, 5, 5);
        ctx.fillStyle = "rgba(120,200,255,0.9)";
        ctx.fillRect(-11, -1, 7, 2);
        ctx.fillRect(4, -1, 7, 2);
        ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.strokeRect(ix - 9, iy - 9, 18, 18);
        ctx.fillStyle = "#fff";
        ctx.fillText("ISS", ix + 14, iy - 8);
      }
    }

    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    function down(e) {
      drag = { x: e.clientX, y: e.clientY, lon: view.lon, lat: view.lat };
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e) {
      if (!drag) return;
      view.lon = drag.lon - ((e.clientX - drag.x) / size) * 180;
      view.lat = Math.max(
        -60,
        Math.min(60, drag.lat + ((e.clientY - drag.y) / size) * 180),
      );
      if (reduced.matches) draw(performance.now());
    }
    function up() {
      drag = null;
      manualUntil = performance.now() + 5000;
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, []);

  const range = iss ? slantRange(MUJ, iss) : null;
  const statusText = {
    acquiring: "Acquiring signal",
    live: "Live · updates every 5 s",
    lost: iss ? "Signal lost · showing last fix" : "Signal lost · retrying",
  }[status];

  return (
    <div className="nx-gs" ref={wrapRef}>
      <div className="nx-gs-globe">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Globe showing the International Space Station and Manipal University Jaipur"
        />
        <span className="nx-gs-hint nx-mono" aria-hidden="true">
          Drag to rotate
        </span>
      </div>
      <div className="nx-gs-panel">
        <p className={"nx-gs-status nx-mono is-" + status}>
          <span className="nx-gs-led" aria-hidden="true" />
          {statusText}
        </p>
        <h3 className="nx-gs-title">
          {iss ? (
            <>
              The ISS is <em>{fmt(range, 0)} km</em> from MUJ right now, over{" "}
              {overLand(iss.lat, iss.lon) ? "land" : "open ocean"}.
            </>
          ) : (
            <>Locking on to the International Space Station…</>
          )}
        </h3>
        <dl className="nx-gs-grid">
          <div>
            <dt>Latitude</dt>
            <dd>
              {iss
                ? `${fmt(Math.abs(iss.lat))}° ${iss.lat >= 0 ? "N" : "S"}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Longitude</dt>
            <dd>
              {iss
                ? `${fmt(Math.abs(iss.lon))}° ${iss.lon >= 0 ? "E" : "W"}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Altitude</dt>
            <dd>{iss ? `${fmt(iss.alt, 1)} km` : "—"}</dd>
          </div>
          <div>
            <dt>Velocity</dt>
            <dd>{iss ? `${fmt(iss.vel, 0)} km/h` : "—"}</dd>
          </div>
          <div>
            <dt>Sunlight</dt>
            <dd>
              {iss
                ? iss.vis === "eclipsed"
                  ? "In Earth’s shadow"
                  : "Daylight"
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Ground station</dt>
            <dd>
              {MUJ.lat}° N, {MUJ.lon}° E
            </dd>
          </div>
        </dl>
        <p className="nx-gs-note">
          Position data from the public{" "}
          <a href="https://wheretheiss.at/" target="_blank" rel="noreferrer">
            Where the ISS at?
          </a>{" "}
          API. Dashed line: the last 40 and next 50 minutes of its ground track.
        </p>
      </div>
    </div>
  );
}
