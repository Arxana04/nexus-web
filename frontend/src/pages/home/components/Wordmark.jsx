import { useId } from "react";
import {
  WORDMARK_H,
  WORDMARK_LETTERS,
  WORDMARK_W,
  WORDMARK_X,
} from "../lib/wordmark.js";

/*
 * NEXUS in the logo's own letterforms. The outline draws itself in when the
 * element gains `is-in` (see useReveal), then fills, and a band of light
 * sweeps across now and then. The X keeps the logo's blue swoosh.
 */
export default function Wordmark({ className = "", ...rest }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={"nx-wm " + className}
      viewBox={`-4 -4 ${WORDMARK_W + 8} ${WORDMARK_H + 8}`}
      aria-hidden="true"
      {...rest}
    >
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={`${id}x`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#2f6bff" />
          <stop offset="0.55" stopColor="#3cc8ff" />
          <stop offset="1" stopColor="#bdf0ff" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={WORDMARK_LETTERS + WORDMARK_X} />
        </clipPath>
      </defs>
      <path
        className="nx-wm-letters"
        d={WORDMARK_LETTERS}
        fill={`url(#${id}f)`}
        pathLength="1"
      />
      <path
        className="nx-wm-x"
        d={WORDMARK_X}
        fill={`url(#${id}x)`}
        pathLength="1"
      />
      <g clipPath={`url(#${id}c)`}>
        <rect
          className="nx-wm-shine"
          x="-260"
          y="-10"
          width="240"
          height={WORDMARK_H + 20}
          fill={`url(#${id}s)`}
        />
      </g>
    </svg>
  );
}
