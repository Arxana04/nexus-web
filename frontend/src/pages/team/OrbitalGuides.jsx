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

function CelestialScale({ target }) {
  return (
    <>
      <g stroke="#74caff" opacity=".11">
        <path d="M48 340H632M340 48V632M128 128L552 552M128 552L552 128" />
        <path
          strokeDasharray="3 7"
          d="M80 245H600M80 435H600M245 80V600M435 80V600M107 182Q340 270 573 182M107 498Q340 410 573 498M182 107Q270 340 182 573M498 107Q410 340 498 573"
        />
        {[245, 340, 435].flatMap((x) =>
          [245, 340, 435].map((y) => (
            <path
              key={x + "-" + y}
              transform={`translate(${x} ${y})`}
              d="M-6 0H6M0 -6V6"
              strokeWidth="2"
            />
          )),
        )}
      </g>
      <circle
        className="celestial-ring"
        cx="340"
        cy="340"
        r="288"
        stroke="#74caff"
        strokeDasharray="89 14 4 12 22 145 7 159"
        opacity=".28"
      />
      {Array.from({ length: 72 }, (_, i) => {
        const angle = i * 5,
          major = i % 6 === 0,
          cardinal = i % 18 === 0;
        return (
          <g
            key={i}
            transform={`rotate(${angle} 340 340)`}
            className={cardinal ? "scale-primary" : "scale-minor"}
          >
            <path
              d={
                cardinal
                  ? "M336 36H344L340 43ZM340 44V62"
                  : major
                    ? "M340 40V54"
                    : "M340 42V48"
              }
              stroke="#91c8ec"
              opacity={major ? 0.3 : 0.18}
            />
            {major &&
              !(angle === 240 && target.x < 90) &&
              !(angle === 120 && target.x > 360) && (
                <text
                  transform={`translate(340 24) rotate(${-angle})`}
                  textAnchor="middle"
                  dy=".35em"
                  fill="#9dcef1"
                >
                  {String(angle).padStart(3, "0")}°
                </text>
              )}
          </g>
        );
      })}
    </>
  );
}
export function OrbitalGuides({ target }) {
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
      <CelestialScale target={target} />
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
