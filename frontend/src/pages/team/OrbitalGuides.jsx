export function GuideRings() {
  return (
    <>
      <circle cx="340" cy="340" r="261" strokeDasharray="2 7" />
      <circle cx="340" cy="340" r="227" strokeOpacity=".15" />
      <circle cx="340" cy="340" r="281" strokeOpacity=".15" />
      <path d="M340 47v45m0 497v45M47 340h45m497 0h45M141 141l19 19m360 360 19 19m0-398-19 19M160 520l-19 19" />
      <path
        d="M106 194a274 274 0 0 1 135-110m279 61a274 274 0 0 1 89 113M568 489a274 274 0 0 1-124 102"
        strokeOpacity=".42"
      />
    </>
  );
}

export function OrbitalGuides() {
  return (
    <svg
      className="orbital-guides"
      viewBox="0 0 680 680"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="orbit-light">
          <stop stopColor="var(--accent-strong)" stopOpacity=".22" />
          <stop offset="1" stopColor="var(--indigo)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="340" cy="340" r="284" fill="url(#orbit-light)" />
      <g stroke="var(--accent)" strokeOpacity=".24">
        <GuideRings />
        <ellipse
          cx="340"
          cy="340"
          rx="312"
          ry="100"
          transform="rotate(-23 340 340)"
          strokeOpacity=".25"
        />
      </g>
      <g fill="var(--silver)">
        <circle cx="541" cy="175" r="2.7" />
        <circle cx="162" cy="530" r="2.2" opacity=".64" />
        <circle cx="81" cy="329" r="1.8" opacity=".68" />
        <circle cx="583" cy="435" r="2.4" opacity=".7" />
      </g>
    </svg>
  );
}
