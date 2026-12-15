# Frontend UI/UX guide

The home page (`frontend/src/pages/home/`) is the quality benchmark for every public page. About Us, Team, Events, Projects and Contact should look like they belong to the same site and reach the same level of polish, accessibility and performance. This guide lists what to reuse, what values to match and what to check before opening a PR.

Open [localhost:5173](http://localhost:5173) and compare your page against Home at 1440×900 and 375×812 while you work.

## The bar

A page is ready when it:

- uses the same colours, type, spacing and buttons as Home (tokens below), not a new palette
- opens with a clear title section (kicker, large heading with the cyan dot, lede)
- shows real club content from the API or `lib/content.js`, never placeholder or invented facts
- works with keyboard only, has visible focus and passes contrast
- respects `prefers-reduced-motion` and stays usable if JavaScript animation or WebGL fails
- has no horizontal scroll at 375 px and no layout shift when images load
- passes `npm run lint`, `npm run format:check`, `npm run build` and `node tests/pages.mjs`

## Look and feel

- **Black, not blue.** Backgrounds are near-black neutrals. Colour comes from photography and small cyan accents.
- **Light from content.** Imagery, glows and the Earth provide light; panels stay subtle (`--panel`, `--line`).
- **Mission-control detail.** Small uppercase mono labels (`.nx-mono`) for metadata, coordinates, counters and captions.
- **Calm motion.** Short reveals as sections enter, hover feedback and one signature interaction per page at most. No scroll-jacking, parallax-heavy scrolling or long pinned sequences.

## Design tokens

Tokens are CSS custom properties on `.nx-home` in [`home.css`](../frontend/src/pages/home/home.css). Use the token names, not raw values.

### Colour

| Token                           | Value                           | Use                                                       |
| ------------------------------- | ------------------------------- | --------------------------------------------------------- |
| `--bg0`                         | `#000000`                       | Hero, orbit strip, footer, header backdrop                |
| `--bg`                          | `#050506`                       | Default page background                                   |
| `--bg2` / `--bg3`               | `#0b0b0e` / `#131317`           | Alternating sections, cards                               |
| `--panel`                       | `rgba(255,255,255,.035)`        | Card and panel fill                                       |
| `--line` / `--line2`            | white at 9% / 20%               | Dividers, borders, hover borders                          |
| `--text`                        | `#f4f4f6`                       | Headings and body                                         |
| `--dim`                         | `#a3a3ad`                       | Secondary text, ledes                                     |
| `--faint`                       | `#6e6e78`                       | Captions and credits only, never body copy                |
| `--cyan`                        | `#3cc8ff`                       | Accent: the heading dot, links, focus ring, active states |
| `--blue`, `--violet`            | `#2f6bff`, `#8a6bff`            | Gradients and glows only                                  |
| `--paper`, `--ink`, `--ink-dim` | `#ecebe5`, `#121317`, `#56585f` | Light "editorial" panels such as the Dispatch             |

Keep cyan to accents. A page should not have large cyan or blue areas.

### Type

| Token         | Family                          | Use                                    |
| ------------- | ------------------------------- | -------------------------------------- |
| `--f-display` | Space Grotesk Variable          | Headings and body                      |
| `--f-mono`    | JetBrains Mono Variable         | Labels, metadata, numbers (`.nx-mono`) |
| `--f-serif`   | Instrument Serif (incl. italic) | Occasional editorial emphasis only     |

The fonts are installed with `@fontsource` packages, so no third-party font CDN is needed. Import them once per page entry, as `HomePage.jsx` does.

| Element      | Size                              | Notes                                                                                        |
| ------------ | --------------------------------- | -------------------------------------------------------------------------------------------- |
| Section `h2` | `clamp(2.5rem, 6.2vw, 5.8rem)`    | weight 600, line-height .95, tracking −0.045em, end with `<span className="nx-dot">.</span>` |
| Lede         | about 1.15–1.3rem                 | colour `--dim`, max about 54ch                                                               |
| Body         | 16px / 1.55                       |                                                                                              |
| Mono label   | 11.5px, uppercase, tracking .08em | `.nx-mono`                                                                                   |

Use one `h1` per page, then `h2` per section and `h3` inside cards.

### Spacing and layout

- `--gutter`: `clamp(20px, 5vw, 64px)`, the page edge padding
- `.nx-wrap`: centred content column, max 1320px
- `.nx-section`: vertical rhythm `clamp(88px, 12vw, 168px)`
- Grids use `minmax(0, 1fr)` columns so long words never force overflow

Breakpoints used on Home: 1100px (tighten grids), 900px (burger menu, stacked splits), 700px (mobile hero), 560px (single column). Use the same ones.

### Motion

- Easing: `--ease` (`cubic-bezier(.2,.7,.1,1)`); durations 0.3–0.9s
- Entrance: add `data-reveal` and call `useReveal(rootRef)` from `components/fx.jsx`. Elements fade and rise 28px once, then stay visible.
- Stagger with `style={{ "--d": "120ms" }}`, under 400ms total
- Everything must degrade under `prefers-reduced-motion`: Home's global rule collapses durations, and canvas or WebGL loops render one static frame

## Building blocks

Reuse these from `frontend/src/pages/home/` instead of rebuilding them.

| Piece         | Where                                                  | Use it for                                                         |
| ------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| Section head  | `.nx-head`, `.nx-head-split`, `.nx-kicker`, `.nx-lede` | Every section opening: `<span>02</span> Label` kicker, `h2`, lede  |
| Buttons       | `.nx-btn`, `.nx-btn-ghost`, `.nx-btn-small`            | One primary action per view; ghost for secondary                   |
| Tags          | `.nx-tags`                                             | Topic chips on cards                                               |
| `Scramble`    | `components/fx.jsx`                                    | Short mono labels that decode in; one or two per page              |
| `useReveal`   | `components/fx.jsx`                                    | Section entrance animation                                         |
| `IstClock`    | `components/fx.jsx`                                    | Any time shown to visitors (always Jaipur time)                    |
| `NexusSymbol` | `components/NexusSymbol.jsx`                           | The animated orbit logo; never stretch or recolour it              |
| `Wordmark`    | `components/Wordmark.jsx`                              | NEXUS in the logo's own letterforms; do not retype NEXUS in a font |
| `Starfield`   | `components/Starfield.jsx`                             | Subtle background stars for a page hero                            |
| `OrbitRing`   | `components/OrbitRing.jsx`                             | Image carousels (accessible: drag, arrows, keyboard)               |
| `HomeHeader`  | `components/HomeHeader.jsx`                            | Header with active link, mobile menu and focus handling            |

Heavy pieces (`EarthHorizon`, `LogoMatrix`, `GroundStation`) belong to Home. Other pages should not add another WebGL hero; a photograph with `Starfield` is enough.

### Using the system on another page

The tokens and classes are scoped to `.nx-home` so Home cannot leak into pages that have not migrated. Until they move into a shared stylesheet:

1. Keep your page inside `SiteLayout` unless the page owner and reviewers agree to give it its own header and footer like Home.
2. Copy the token values from this guide into your page's stylesheet under your page's root class, with the same names, so a later move to shared tokens is a rename-free change.
3. Do not import `home.css` into another page; it is large and styles Home-specific sections.

Moving the tokens, buttons and section head into a shared file is welcome as its own PR. Coordinate with the other page owners first, because it touches every page.

## Imagery

- Prefer real club photography (events, team, builds). Ask before publishing members' faces or names.
- Space imagery: NASA images are public domain; credit them in the page or footer ("NASA · ISS Expedition 74"). ESA and others have their own licences; check before use.
- AI-generated images are allowed only for illustrations, must be labelled as such in the credits, and must never depict real members, real events or claimed club hardware.
- Export as WebP, sized for the slot (1200px wide is plenty for cards, 2048px for full-bleed). Keep each image under about 400 KB.
- Always set `alt` (empty `alt=""` for decorative images), `width`/`height` or `aspect-ratio`, and `loading="lazy"` below the fold.
- Store page images in `frontend/src/pages/<page>/assets/` and import them, so Vite fingerprints them.

## Content and voice

- Short, plain sentences. Say what Nexus does, not adjectives about it.
- Facts must be real: department (CSE), established December 2020, faculty coordinator, membership fee. Check with the club before adding numbers.
- Page text that editors manage comes from `getPageContent(slug)` with fallback copy in `lib/content.js`. Design for long and short titles and for an empty list.
- Times are Indian Standard Time; use `IstClock` or format with `Asia/Kolkata`.

## Accessibility checklist

- Skip link to `main`, landmarks (`header`, `main`, `footer`, `nav` with `aria-label`)
- Visible focus: the cyan ring from `:focus-visible`; never `outline: none` without a replacement
- Text contrast at least 4.5:1; `--faint` is for captions only
- Hit targets at least 40×40px on touch
- Menus and dialogs: focus moves in, Escape closes, focus returns, page scroll locks while open (see `HomeHeader`)
- Canvas and decorative SVG get `aria-hidden="true"`; the same information must exist as text
- Carousels: buttons with labels, keyboard arrows, a visible position indicator

## Performance budget

Home today, for reference: JS about 264 KB (88 KB gzip) for the whole app, CSS about 45 KB. Another page should add no more than about 30 KB of gzip JS and 15 KB of CSS.

- No new runtime dependencies for effects that CSS or a small component can do
- Animations use `transform` and `opacity`; pause canvas loops off-screen (IntersectionObserver) and in hidden tabs
- Cap canvas pixel ratio at 1.5
- Do not call the API on an interval unless `VITE_API_URL` is set (see `useHomeContent`)

## Before you open a PR

1. Compare with Home at 1440×900, 1024×768 and 375×812. No horizontal scroll.
2. Tab through the page; every control is reachable and visible.
3. Turn on reduced motion in the OS and reload.
4. Block the API (stop the backend) and confirm the fallback copy renders.
5. Run the frontend checks from [CONTRIBUTING.md](../CONTRIBUTING.md) and `node tests/pages.mjs` against `npm run build:pages`.
6. Attach desktop and mobile screenshots to the PR and list image sources and licences.
