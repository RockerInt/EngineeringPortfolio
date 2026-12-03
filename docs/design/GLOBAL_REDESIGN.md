# Global Redesign: Dark Experimental Engineering

Status: implemented on branch `design/dark-experimental` (2026-12-03).
Supersedes the Hallmark/Ribbon system recorded in `/design.md`.

## 1. Design philosophy

The portfolio presents one person with two lines of work, software engineering and digital experiences, as a single body of practice. The system borrows the language of an experimental studio (a black field, monumental type, an object rendered in light) and disciplines it with the language of an engineering document (identifiers, hairlines, specification rows, legends, figure captions).

Three rules hold everywhere:

1. **Typography carries the identity.** No decorative illustration competes with it. The one rendered object (the monolith) appears once, on the home page.
2. **Metadata is information.** Every mono label states something true: an index, a count of real items, a confirmed period, a category from the content. Nothing is a placeholder or a fake read-out.
3. **Motion explains arrival.** Things resolve into focus when they first appear, and respond under the pointer when they are actionable. Nothing loops for its own sake except the one live-state indicator.

## 2. Principles taken from the reference component

The reference (`experience-hero.tsx`, a React + three.js + GSAP agency hero) was not in the repository at implementation time. The principles below come from the brief's description of it. They were translated into this codebase, not copied.

| Reference principle | Translation here |
|---|---|
| Deep black background, liquid shader, organic movement | `#020202` field. On the home hero, a domain-warped fbm "liquid" in a fragment shader, near-black, lit only along its ridges. |
| Abstract 3D monolith, atmospheric lighting, spatial depth | A raymarched rounded slab in the same shader. It reflects the liquid, with fresnel rim light and one specular highlight. A CSS slab stands in for it when WebGL does not run. |
| Mouse-responsive effects | The liquid leans and the monolith turns toward the pointer, smoothed per frame. |
| Monumental uppercase type, strong hierarchy | Archivo 700–800 uppercase with tight negative tracking. The name is set at up to 15svh. |
| Monospace metadata, status indicators, command panels | JetBrains Mono uppercase labels, the hero "console" (spec rows as cells), section identifiers `[01] ────`, a breathing square for true live states only. |
| Thin borders, restrained translucent surfaces | 1px hairlines everywhere. The only translucent surface is the sticky bar (scrim + backdrop blur). |
| Large typographic CTAs, magnetic interaction | Primary hero CTA and the closing email link are large, framed and magnetic (fine pointers only). |
| GSAP blur-to-focus, staggered reveals | CSS keyframes: `focus-in` (blur → focus, staggered by `--i`) on load, `reveal` and `unveil` on scroll timelines. |

**Not carried over:** the agency name, statistics, awards, retention rates, client lists and availability badges. The hero's status line states a confirmed fact (current role at Alwon). The project-status square appears only on work marked `stage: in-development` in the content.

## 3. Global design system

All tokens live in `src/styles/tokens.css`. Components read roles only.

### Color

| Token | Value | Use |
|---|---|---|
| `--color-paper` | `#020202` | Page field |
| `--color-paper-2` | `#0a0a0a` | Band sections (one step up) |
| `--color-paper-3` | `#111111` | Hover surfaces, figure backing |
| `--color-rule` | `#262626` | Structural hairlines |
| `--color-rule-2` | `#171717` | Row separators |
| `--color-ink` | `#f5f5f5` | Primary text |
| `--color-ink-2` | `#b4b4b4` | Secondary text |
| `--color-muted` | `#888888` | Metadata, dimmed statement lines |
| `--color-accent` | `#ffffff` | Primary button, live state, current marker |
| `--color-ghost` | `#1c1c1c` | Decorative footer wordmark only (aria-hidden) |

Measured contrast on `#020202`: ink 19.0:1, ink-2 10.0:1, muted 5.85:1. On `#111111`, muted is 5.33:1. Every text role passes WCAG AA for body text on every surface.

**Decision: monochrome, no secondary accent.** The previous amber accent was removed. Emphasis comes from brightness (ink vs. muted), weight and scale. The project screenshots supply the only colour on the site, which makes them read as exhibits.

### Typography

| Role | Family | Notes |
|---|---|---|
| Display (`--font-display`) | Archivo Variable (wght 100–900) | Headings, names, numerals. Uppercase for h1/h2 via `--head-case`. |
| Body (`--font-body`) | Inter Variable | Reading text, leads. |
| Metadata (`--font-mono`) | JetBrains Mono 400 | Labels, indexes, dates, stacks, code names. Uppercase, `0.08em` tracking. |

Scale: `--text-2xs` (11px mono) up to `--text-mega` (clamp 3.5rem → 15rem). Headline sizes are fluid. The hero name is also capped by `svh` so the first screen holds together on short laptops.

Fonts are self-hosted via Fontsource (OFL licences), `font-display: swap`, split by `unicode-range` so only the Latin subsets download for this content. Archivo uses the weight axis only. The width-axis file would add about 55 KB for a difference that does not show at these sizes.

Light-weight (300) Archivo numerals are the chronological markers (years in the timeline and trajectory, repository indexes).

### Spacing, layout, grid

- 4px base scale (`--space-3xs` … `--space-4xl`). Section rhythm is fluid: `--section-gap: clamp(96px, 12vw, 192px)`.
- One container: `--container: 1520px`, `--gutter: clamp(16px, 4vw, 64px)`.
- 12-column grid at ≥60rem for asymmetric compositions (hero, About intro, Home digital set). Inner page heads draw the 12 columns faintly as guides.
- Square corners everywhere (`--radius: 0`).

### Borders and surfaces

- Hairlines only (`1px`). A brighter `--color-ink` hairline opens a chapter, `--color-rule` separates structure, `--color-rule-2` separates rows.
- `.band` steps one surface up with hairlines at both edges: the tonal variation between sections.
- `.ticks` draws four plotter-style corner marks (one pseudo-element, eight gradients) on figures, the diagram sheet and the portrait.
- `.atmos` adds a static radial light behind page heads, the closing CTA and the footer.
- A fixed SVG-noise grain (`body::after`, 3.5% opacity) gives the whole site one continuous texture.

### Components of the system

| Primitive | Where | Role |
|---|---|---|
| Section identifier `.ident` | `Section.astro`, any head | `[NN]` index + running hairline (+ optional tag) |
| Section head `.head` | `Section.astro` | Identifier, monumental h2, lead aligned to the right column |
| Metadata `.label` / `.num` | global | Mono uppercase / tabular |
| Spec rows `.spec` | global | Command-style definition rows |
| Console | Home hero | Spec rows as horizontal cells |
| Buttons `.btn`, `.btn-primary`, `.btn-lg` | global | Square, mono uppercase; primary inverts on hover |
| Links `.link` | global | Mono uppercase, offset underline, arrow icons |
| Stack lists `.tags` | global | One mono line, slash-separated (no pills) |
| Register `.register` | global | Ruled lists |
| Live state `.dot` | global | Breathing square, true states only |

## 4. Motion strategy

Tokens: `--ease-out` (expo-like), `--dur-micro` 140ms, `--dur-short` 280ms, `--dur-long` 900ms, `--reveal-shift` 24px, `--reveal-blur` 10px, `--stagger` 90ms.

| Move | Mechanism | Purpose |
|---|---|---|
| `focus-in` | CSS keyframes on load, staggered by `--i` | The opening screen and page heads resolve in reading order |
| `reveal` | CSS scroll timeline (`view()`), fixed 240px range | Blocks arrive as they enter. Fixed lengths mean a tall diagram finishes as fast as a short row. |
| `unveil` | CSS scroll timeline, clip-path | Screenshots and the portrait open from the top edge |
| Hover | transitions on transform/opacity/colour | Titles shift, arrows nudge, captures go full colour with a slow push-in |
| Magnetic | `src/scripts/magnetic.ts` | Two large CTAs lean toward the pointer (transform only) |
| Field | `src/scripts/hero-field.ts` | Slow liquid and monolith rotation, pointer-reactive |
| Scroll cue / live square | CSS keyframes | Point to content below / mark a true live state |

Guarantees:

- Every element's resting state is its final state. Content is visible without JavaScript, where scroll timelines are unsupported, under `prefers-reduced-motion: reduce` and in print.
- Reduced motion: all keyframes and transitions collapse (`base.css`), the magnetic script never attaches, and the field draws one still frame and attaches no listeners.
- No scroll-jacking and no smooth-scroll library. Native scrolling throughout.
- Motion uses transform, opacity, clip-path and filter (blur on load only), so there is no layout shift.

## 5. Component architecture

Astro-first. No framework runtime was added.

```
src/
├── components/
│   ├── Header.astro        global navigation (numbered, mono, full-height mobile panel)
│   ├── LangSwitch.astro    EN / ES two-state switch, one accessible link
│   ├── Footer.astro        brand statement, columns, edge-cut name wordmark
│   ├── PageHero.astro      inner-page head: crumbs, monumental h1, column guides
│   ├── Section.astro       section identifier + head (the SectionHeader)
│   ├── HeroField.astro     home backdrop: CSS fallback + canvas + scrim
│   ├── ArchDiagram.astro   DSR.Architecture layers as a technical drawing with legend
│   ├── SystemMap.astro     framework → applications relationship drawing
│   ├── WorkRow.astro       register row (engineering projects)
│   ├── WorkFeature.astro   screenshot showcase (digital projects)
│   ├── Timeline.astro      experience: year markers, mono dates
│   ├── SkillGroups.astro   expertise as a ruled specification grid
│   ├── ContactCta.astro    closing statement + magnetic email
│   └── …                   Portrait, Status, ModuleMap, Background, ExtLink
├── scripts/
│   ├── hero-field.ts       vanilla WebGL 1 field (no dependency)
│   └── magnetic.ts         magnetic CTA behaviour
└── styles/
    ├── tokens.css          the design tokens
    ├── base.css            element defaults
    ├── motion.css          the motion system
    └── global.css          shared primitives and print
```

The brief's example names map to existing components rather than new wrappers: GlobalNavigation → `Header`, SectionHeader/SectionIdentifier → `Section` (+ `.ident`), TechnicalMetadata → `.label`/`.spec`, ProjectShowcase → `WorkFeature`, ExperienceTimeline → `Timeline`, TechnicalGrid → `SkillGroups`, PrimaryCTA → `.btn-primary` + `ContactCta`, GlobalFooter → `Footer`. MotionWrapper is not needed: motion is selector-driven in `motion.css`.

## 6. Why no React, three.js or GSAP

React was not installed, and the brief says not to install it automatically. The only part of the reference that needs runtime code is the WebGL scene. One fragment shader plus about 150 lines of TypeScript draw it.

| Option | Approx. JS cost (gzipped) |
|---|---|
| React + react-dom + three + @react-three/fiber + drei + GSAP | ~250 KB+ |
| This implementation (`hero-field.ts`) | **3.0 KB**, home page only |

Blur-to-focus and staggered reveals are CSS keyframes. Scroll reveals use native scroll timelines. Neither needs GSAP. Tailwind and shadcn were not introduced: the project's scoped-CSS + tokens strategy was kept. `public/_headers` (`script-src 'self'`) needs no change, because every script is a bundled file.

## 7. Performance considerations

- Static output, unchanged routing and content collections.
- JS per page (gzipped): inner pages ≈ 0.4 KB (menu toggle + magnetic). Home ≈ 3.8 KB (adds the field).
- The field starts after `load` and an idle callback, so it never competes with LCP. It renders at native resolution up to 2× DPR within a 2.2-megapixel budget (about 1.3× CSS resolution on a 1440×900 retina hero). It times its first 40 frames and halves the budget if the GPU averages over 26 ms a frame. The monolith's silhouette is antialiased analytically in the shader, and its reflection is kept low-frequency so rounded edges do not band. It uses `powerPreference: 'low-power'`, pauses off-screen (IntersectionObserver) and in hidden tabs, and does not start below 48rem or with Save-Data.
- Images: Astro `<Picture>` with AVIF/WebP, explicit dimensions, lazy below the fold, `fetchpriority="high"` only on the first Digital capture, detail-page covers and the About portrait.
- Fonts: three self-hosted families, subset by unicode-range. The Latin files are about 35 KB (Archivo), 48 KB (Inter) and the mono 400 face.

## 8. Responsive behaviour

| Range | Behaviour |
|---|---|
| < 40rem (phone) | Single column. Hero name at ~15vw, console as stacked rows, no WebGL (CSS slab behind the text). Expertise cells stack without min-height, the diagram's pipeline stacks without connectors. 44px+ touch targets. |
| 40–60rem | Two-column expertise grid, timeline rows in three columns from 48rem. The field runs from 48rem with the monolith centred behind the text and a stronger scrim. |
| 60–76rem | 12-column compositions (hero split, asymmetric digital set, About intro offset). The nav is still the full-height panel. |
| ≥ 76rem | Inline numbered navigation (the breakpoint fits the longer Spanish labels). Diagram gains its side legend at 68rem. |

The hero is `100svh − header`, and its type is capped by height so the first screen fits short laptop viewports. No horizontal overflow was found at 375, 768 or 1440 in English or Spanish.
