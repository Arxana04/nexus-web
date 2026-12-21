import { useEffect, useRef } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&<>/\\";
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Text that decodes from random glyphs. It runs on mount (after `delay` ms),
 * on hover, and with `idle` glitches a single letter every few seconds.
 * Screen readers get the plain text from a visually hidden copy.
 */
export function Scramble({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  hover = true,
  idle = false,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text;
    if (reducedMotion()) return;
    let raf = 0;
    let timers = [];

    function run(duration = 700) {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const order = [...text].map((_, i) => i / text.length);
      const tick = (now) => {
        const p = (now - start) / duration;
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === " " || p > order[i] * 0.7 + 0.3) out += ch;
          else out += CHARS[(Math.random() * CHARS.length) | 0];
        }
        el.textContent = out;
        if (p < 1) raf = requestAnimationFrame(tick);
        else el.textContent = text;
      };
      raf = requestAnimationFrame(tick);
    }

    function glitch() {
      const i = (Math.random() * text.length) | 0;
      if (text[i] === " ") return;
      el.textContent =
        text.slice(0, i) + CHARS[(Math.random() * 26) | 0] + text.slice(i + 1);
      timers.push(setTimeout(() => (el.textContent = text), 140));
    }

    if (delay >= 0) timers.push(setTimeout(() => run(900), delay));
    const onEnter = () => run();
    if (hover) el.addEventListener("pointerenter", onEnter);
    let interval;
    if (idle) interval = setInterval(glitch, 2600 + Math.random() * 2400);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      clearInterval(interval);
      el.removeEventListener("pointerenter", onEnter);
    };
  }, [text, delay, hover, idle]);

  return (
    <Tag className={className}>
      <span className="nx-sr">{text} </span>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
    </Tag>
  );
}

/**
 * Adds `is-in` to every `[data-reveal]` element inside root once it enters
 * the viewport. Elements are visible by default when JS or motion is off.
 */
export function useReveal(rootRef, deps = []) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.classList.add("nx-js");
    const show = (el) => el.classList.add("is-in");
    const still = reducedMotion() || !("IntersectionObserver" in window);
    const io = still
      ? null
      : new IntersectionObserver(
          (entries) => {
            for (const e of entries)
              if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
                show(e.target);
                io.unobserve(e.target);
              }
          },
          { rootMargin: "0px 0px -6% 0px", threshold: 0 },
        );
    const watch = () =>
      root
        .querySelectorAll("[data-reveal]:not(.is-in)")
        .forEach((el) => (still ? show(el) : io.observe(el)));
    watch();
    // Content that renders later (API data, re-renders) must be observed too,
    // or it would stay invisible.
    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      io?.disconnect();
      mo.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** A live clock in India Standard Time, updated every second. */
export function IstClock({ className }) {
  const ref = useRef(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => {
      if (ref.current) ref.current.textContent = fmt.format(new Date());
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <time className={className} ref={ref} suppressHydrationWarning>
      --:--:--
    </time>
  );
}
