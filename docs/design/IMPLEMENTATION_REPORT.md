# Implementation Report: Dark Experimental Engineering

Date: 2026-12-03 · Branch: `design/dark-experimental` (uncommitted at time of writing)
Design rationale: [`GLOBAL_REDESIGN.md`](./GLOBAL_REDESIGN.md). This report replaces the previous Hallmark/Ribbon report, which is still in git history.

## 1. What changed

A site-wide visual redesign. Routing, content collections, i18n structure, SEO, CSP and the résumé PDF pipeline are unchanged.

- **Design system** rewritten: `tokens.css` (monochrome palette, Archivo/Inter/JetBrains Mono, fluid scale, motion tokens), `base.css`, `motion.css` (focus-in / reveal / unveil), `global.css` (identifiers, metadata, buttons, figures with corner ticks, registers, prose, print).
- **Atmosphere**: one fixed grain layer site-wide. Static light (`.atmos`) behind page heads, the closing CTA and the footer. The WebGL field on the home hero only.
- **Every page and shared component restyled.** Nothing was redesigned in isolation.

## 2. Pages and components redesigned

| Area | Change |
|---|---|
| Header (global navigation) | Translucent blurred bar, monolith glyph + uppercase name, numbered mono links with drawn underline, EN / ES two-state switch, full-height numbered mobile panel (≤76rem). |
| Footer | Brand statement in two tones, three columns with mono labels, edge-cut name wordmark (decorative). |
| Home hero | Full-screen. Status line derived from the open-ended role in `src/content/experience`, monumental name as h1 with the role, the brand statement, value proposition, magnetic primary CTA, a profile "console" of spec cells, scroll cue, WebGL field behind. |
| Home 01, Two lines of work | Lettered/counted columns, numbered registers. |
| Home 02, Selected work | DSR.Architecture flagship with the redrawn architecture diagram, register rows for the other projects, then an asymmetric digital set (one full-width, two offset). |
| Home 03, Profile | Grayscale portrait in a ticked frame, display-type statement. |
| Home 04, Experience | Light numeral year markers, uppercase orgs, mono periods, live square on the current role. |
| Home 05, Expertise | Ruled specification grid of seven domains (no pills). |
| Contact CTA | Display-size question, framed magnetic email that inverts on hover. |
| Page heads (all inner pages) | Mono breadcrumb, uppercase h1, 12-column guide lines, static light. |
| About | Asymmetric intro, trajectory with light numeral periods, numbered principles. |
| Engineering | Case-study rows, the architecture drawing, a new **SystemMap** (DSR.Architecture → DsrWebApp / UserPermissionApi, labelled with the packages each uses per their READMEs), numbered focus areas. |
| Digital Experiences | Large alternating showcases with index, category, role/stack spec rows, unveil-on-scroll and colour-on-hover captures. |
| Experience | Full timeline with sticky year/period column. |
| Open Source, Résumé, Contact, Project detail, 404 | Same primitives: light numeral indexes, mono metadata, large "Next" link, mono module names. |
| ArchDiagram | Now a technical drawing on a dot-grid sheet: layer codes L1–L3, square frames, numbered pipeline joined by connectors, highlighted Domain core, dashed "Planned" frame in a side column with a legend (built / planned / dependency direction). |

### Content edits (both languages)

- `home.hero`: words for the status line (`now`, `at`) and the scroll cue. The role and organisation come from the experience collection, not from copy.
- `skills`: same items, regrouped under the brief's domain names and order: Software Architecture, Backend Engineering, Distributed Systems, Data & Persistence, Cloud & DevOps, Frontend Engineering, Engineering Practices. This also changes the labels on `/resume/` and therefore in the printed PDF.
- `diagram.legend`: legend labels for the architecture drawing.
- `engineering.system`: labels for SystemMap and the package lists each application uses (from the repositories' READMEs as quoted in `src/content/projects`).

No metric, achievement, client, availability claim or project status was added. Status squares render only for `stage: in-development` and for the open-ended role.

## 3. Dependencies

| Change | Package | Why |
|---|---|---|
| Added | `@fontsource-variable/archivo` | Display face for monumental uppercase headlines. Weight axis only. OFL. |
| Added | `@fontsource-variable/inter` | Body face named in the brief. Variable, one file per subset. OFL. |
| Removed | `@fontsource/figtree`, `@fontsource/instrument-sans` | Replaced by the above. |
| Kept | `@fontsource/jetbrains-mono` | Metadata face. |

**Not added:** React, three.js, @react-three/fiber, drei, GSAP, Tailwind, shadcn, Lenis. The 3D scene is about 150 lines of WebGL 1 in `src/scripts/hero-field.ts` (3.0 KB gzipped). The reveals are CSS. See GLOBAL_REDESIGN §6 for the bundle comparison.

## 4. Interactions implemented

| Interaction | Where | Notes |
|---|---|---|
| Blur-to-focus staggered entrance | Home hero, every page head | CSS, `--i` stagger |
| Scroll reveal | Section heads, rows, cells, diagram frames | CSS scroll timeline, fixed 240px range |
| Image unveil | Showcases, portrait, detail covers | CSS scroll timeline, clip-path |
| Liquid shader + monolith, pointer-reactive | Home hero | WebGL. Idle start, native resolution up to 2× DPR within a pixel budget that halves on slow GPUs, antialiased silhouette, pauses off-screen and in hidden tabs, still frame with reduced motion, off below 48rem and with Save-Data, CSS fallback scene |
| Magnetic CTAs | Hero primary button, closing email | Fine pointers only, never with reduced motion |
| Hover states | Rows (title shift, arrow), captures (colour + push-in), nav (drawn underline), nodes, cells, buttons (invert) | transform/opacity/colour only |
| Live square | Current role, in-development project | The only looping animation besides the scroll cue |

## 5. Build and validation results

| Check | Result |
|---|---|
| `pnpm validate` (astro check + build + `verify-dist`) | 0 errors, 0 warnings. 31 pages verified (links, one h1, heading order, lang, SEO tags, content rules) |
| axe-core (WCAG 2 A/AA, 2.1 AA, best practices) on home, about, engineering, DSR detail, digital, experience, open source, résumé, contact, `/es/`, 404 | No violations (the decorative 404 numeral was raised to muted ink after the first run) |
| Contrast | ink 19.0:1, ink-2 10.0:1, muted 5.85:1 on the page field. Muted 5.33:1 on the lightest surface |
| Keyboard | First Tab → skip link, second → brand. Visible `:focus-visible` outline. Escape closes the mobile menu and returns focus to the toggle |
| Horizontal overflow | None at 375, 768, 1440 (EN and ES pages sampled). Header measured at 1100/1200/1280 in Spanish, which moved the nav collapse to 76rem |
| Reduced motion | Full-page captures under `reducedMotion: 'reduce'` render every section in its final state |
| End-of-page reveals | Scrolled to the bottom of 8 pages: every block in view at full opacity |
| Print | `/resume/` printed to A4: white paper, sentence-case heads, no grain/atmosphere/chrome, layout intact |
| CSP | No change needed. All scripts are bundled files, the grain is a `data:` image, inline `--i` styles are covered by `'unsafe-inline'` styles |
| JS shipped (gzipped) | Inner pages ≈ 0.4 KB. Home ≈ 3.8 KB |
| Independent code review | No blocking defects. Applied: context-loss handling (no dead render loop), mediump fallback when highp is unavailable, magnetic rule no longer drops button transitions, status line derived from content instead of hardcoded |

## 6. Remaining limitations

- **The reference file was not available.** `experience-hero.tsx` was not in the repository or nearby folders. The translation follows the brief's detailed description of it. If the file has specific details (exact shader, typography), a follow-up pass can align them.
- **No WebGL context restore.** After a GPU reset the static CSS scene stays for the rest of the visit (marked `ponytail:` in `hero-field.ts`).
- **The field's eligibility is checked once at load.** Widening a narrow window does not start it later. The pointer listener stays attached while the hero is off-screen (cheap: it only stores two numbers).
- **Scroll-timeline reveals** need Chromium or Safari 26+. Elsewhere content simply appears without animation, by design.
- **Résumé PDFs in `public/resume/` were not regenerated.** Their content is unchanged, but the skill-group labels and fonts differ from the new print output. Run `pnpm build && pnpm resume:pdf && pnpm build` once the new labels are approved.
- **Lighthouse / Core Web Vitals** were not measured in this pass. The JS and font budgets are small and the field starts after load, but a field measurement on the deployed preview is still due.
- **Older design docs** (`docs/design/DESIGN_AUDIT.md`, `DESIGN_DECISIONS.md`, `VISUAL_DIRECTION.md`, `DESIGN_REFERENCES.md`) describe the previous system. `/design.md` now carries a "superseded" note. The others were left untouched.
- **Engineering imagery:** no real application screenshots exist for Alwon, DsrWebApp or UserPermissionApi in the repository. Their representation is the architecture drawing, the system map and the module maps. No mock-up was fabricated.
