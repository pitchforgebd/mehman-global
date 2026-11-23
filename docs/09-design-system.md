# 09 — Design System (Unslop)

> **Always use the installed `unslop` skill for any UI/design work.** This document defines the project-specific direction; where the skill and this doc conflict, follow the skill's anti-slop rules and record the decision in `DECISIONS.md`.

## 1. Design direction: "Manifest"

A recruitment agency that moves skilled people from Bangladesh to job sites worldwide. The visual language borrows from **logistics paperwork and travel documents** — manifests, boarding passes, passport stamps, route maps, trade-test certificates — rendered with editorial restraint.

Keywords: _credible, industrial, precise, warm, human._
Not: _techy SaaS, glossy, playful, futuristic._

What makes it ours:

- **Data labels in mono** (licence numbers, country codes, deployment counts) like a manifest: `DAC → RUH · 1,240 deployed`.
- **Hairline rules and grids** instead of drop shadows and floating cards.
- **Route lines** (thin SVG arcs) connecting Dhaka to destination cities in the network section and as subtle dividers.
- **Real photography** of workers, trade tests, departures — treated consistently (see §7).
- **Asymmetric editorial layouts** — not every section is a centred title + 3 equal cards.

## 2. Anti-slop rules (hard bans)

- No purple/blue/pink gradients, no gradient text, no mesh/blob backgrounds, no glassmorphism, no neon glows.
- No emoji as icons. No "sparkles" icons. No icon-in-a-pastel-circle grid repeated on every section.
- No centred hero with a gradient headline and two pill buttons as the default.
- No `rounded-3xl` floating cards with large soft shadows. Radius scale is small (see tokens).
- No identical 3-card grids section after section — vary layouts: split, list, table-like rows, horizontal timeline, logo marquee, stacked documents.
- No fake UI chrome, no 3D illustrations, no stock "handshake" or "people in suits pointing at screens" images.
- No filler copy. Banned words in UI copy and fixtures: _elevate, seamless, unlock, unleash, empower, cutting-edge, revolutionize, game-changer, next-level, world-class, synergy, leverage, delve, tapestry, journey (as metaphor), in today's fast-paced world, look no further, we've got you covered_. Prefer concrete facts: numbers, places, trades, licence IDs, time frames.
- No placeholder "Lorem ipsum" shipped; fixtures use realistic, specific placeholder copy.
- No animation for its own sake (see §8).

## 3. Tokens (Tailwind v4 `@theme` in `src/styles/globals.css`)

Brand colours are editable in Settings → Branding (primary + accent only, contrast-checked). Everything else is fixed.

```css
@theme {
  /* neutrals — warm paper, cool ink (the printing contrast) */
  --color-paper:   #faf8f4;  /* page background */
  --color-paper-2: #f1ede5;  /* muted section */
  --color-ink:     #1c2024;  /* primary text, inverse sections — 15.45:1 on paper */
  --color-ink-2:   #4a5159;  /* secondary text — 7.58:1 */
  --color-ink-3:   #646c77;  /* meta, captions — 5.01:1 paper / 4.55:1 paper-2 */
  --color-rule:    #dfd9ce;  /* hairlines, never text */

  /* brand — taken from the client badge (RL-2337), not invented.
     The logo colours give only ~3:1 with white, so they cannot fill a button on
     paper; they do pass on ink. Hence two tiers. See D-020. */
  --color-brand:        #0a7d43;  /* 5.21:1 white-on-it — buttons, links, focus ring */
  --color-brand-bright: #00a455;  /* the logo green. 5.03:1 on ink */
  --color-brand-deep:   #066435;  /* text on a 10% brand tint — 6.01:1 */
  --color-brand-ink:    #ffffff;

  /* accent — the logo blue, reserved for route arcs and key figures */
  --color-accent:        #1a7093;  /* 5.55:1 white-on-it */
  --color-accent-bright: #29a8da;  /* the logo blue. 6.01:1 on ink */
  --color-accent-deep:   #15607e;  /* text on a 10% accent tint — 5.74:1 */

  /* status */
  --color-success: #16733c;
  --color-warning: #8a5a00;
  --color-danger:  #b4232a;

  /* type — two families (D-033): Inter for interface and headlines, IBM Plex
     Mono for codes and data labels. Archivo with its width axis was tried
     first and read as editorial rather than corporate. */
  --font-display: var(--font-archivo), ui-sans-serif, system-ui, sans-serif;
  --font-sans:    var(--font-archivo), ui-sans-serif, system-ui, sans-serif;
  --font-mono:    var(--font-plex-mono), ui-monospace, monospace;

  /* radius — small, architectural; lg is for media frames only */
  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 10px;

  /* motion */
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 160ms;
  --dur-base: 280ms;
  --dur-slow: 520ms;
}
```

Every pairing above is asserted in `tests/unit/contrast.test.ts`, so a token edit
that breaks WCAG AA fails the build. Brand colours stay editable in Settings →
Branding and are validated with the same `src/lib/contrast.ts` helpers.

Fonts locked in Phase 1 and revised after review (D-033): **Inter** + **IBM Plex Mono** 500, both via `next/font/google` with `display: "swap"`. Weights stop at 600 — `unslop` bans 700–900 headings and says hierarchy comes from size and colour. (Noted from the Archivo attempt, still true: `next/font` rejects `axes` alongside an explicit `weight` list.)

### Type scale (fluid, `clamp`)

| Token | Use | Size |
|---|---|---|
| `display-xl` | Home hero | clamp(2.5rem, 5vw, 4.25rem), Inter 600, tracking -0.025em, line-height 1.05 |
| `display-lg` | Page hero | clamp(2rem, 3.6vw, 3rem), Inter 600, tracking -0.02em |
| `h2` | Section titles | clamp(1.5rem, 2.4vw, 2.125rem), Inter 600, tracking -0.015em |
| `h3` | Cards, steps | 1.25rem–1.5rem |
| `body-lg` | Intros | 1.125rem / 1.65 |
| `body` | Default | 1rem / 1.6 |
| `label` | Eyebrows, interface labels | 0.75rem mono, **sentence case**, tracking 0.04em (D-029) |
| `code` | Airport codes, licence and reference numbers | 0.75rem mono, uppercase, tracking 0.08em — uppercase because the data is written that way (D-029) |

Max text measure 68ch.

### Spacing & grid

- 4 px base; section vertical rhythm: `py-20 md:py-28` default, `py-12` compact.
- Container: max 1280 px, 12-column grid, gutters 24 px (16 px mobile).
- Breakpoints: 360 (min supported), 640, 768, 1024, 1280, 1536.

## 4. Section themes

`default` (paper), `muted` (paper-2), `inverse` (ink background, paper text — use for stats strip, CTA bands, footer). Never more than two inverse sections in a row.

## 5. Signature components

| Component | Design notes |
|---|---|
| **Header** | Paper background, hairline bottom border on scroll, logo left, menu centre-left, CTAs right (primary filled brand, secondary outline). Services opens a 2-column panel with Phosphor duotone icon + one-line description. Mobile: full-screen drawer, large tap targets, CTAs pinned bottom. |
| **Hero slider** | Full-bleed photo with ink overlay at 55–65% (no gradient tint colours), left-aligned headline in condensed display, mono eyebrow with route code (`DAC → DOH`), slide index as `01 / 03`, progress line instead of dots. Respect reduced motion (no autoplay). |
| **Stats ("manifest strip")** | Inverse band, numbers in display font, labels in mono, separated by vertical hairlines; numbers present in HTML, count-up only visual. |
| **Card grid** | Cards are bordered (1px rule), square-ish (radius-sm), hover = border colour → brand + arrow nudge. Image cards: image top with 4:3 ratio, optional accent tag (`EXCLUSIVE`) in mono. |
| **Process steps** | Horizontal timeline on desktop with numbered "ticket stubs" (`STEP 01`) connected by a dashed rule; vertical on mobile. |
| **Route network** | Simplified SVG map or abstract arcs from Dhaka to destination cities; list variant shows country rows like a departures board (country, cities, since-year). |
| **Logo wall** | Grayscale logos, colour on hover; marquee variant uses CSS animation (pauses on hover/focus, disabled for reduced motion). |
| **Testimonials** | Large quote in serif-free display at 1.5rem, attribution in mono; carousel with visible controls, no auto-advance. |
| **Document gallery** | Documents displayed like papers on a desk: white frame, subtle 1px border, slight paper shadow (the only shadow allowed), caption with issuer + number in mono; click → lightbox with zoom. |
| **CTA band** | Inverse or brand background, one sentence, max two buttons; never a gradient. |
| **Forms** | Labels above fields, 48 px fields, clear error text below field, required marker `*`, helper text muted; multi-step form shows a numbered step rail. |
| **Footer** | Inverse; 4 columns (brand + licence + social · services · quick links · HQ contact); company profile download as a document card with QR. |
| **Buttons** | Primary (brand fill), secondary (ink outline), ghost/link (underline on hover). Height 44–48 px. Arrow icon slides 2 px on hover. Radius-sm. |

## 6. Icons

- Library: **Phosphor Icons**, `regular` weight only, one stroke, sizes 16/20/24 (D-024). `unslop` requires one icon set at one size and stroke; duotone adds a second tone per icon, which is how the "icon in a pastel circle on every card" template look begins.
- **Curated registry** `src/icons/registry.ts` — a static map of ~100 icons relevant to the domain (Briefcase, HardHat, Wrench, Lightning, Truck, Package, Airplane/AirplaneTakeoff, GlobeHemisphereEast, IdentificationCard, Certificate, Stamp, ClipboardText, UsersThree, Handshake, Buildings, Factory, Drop (oil & gas), FirstAidKit, ForkKnife, Broom, ShieldCheck, Clock, MapPin, Phone, EnvelopeSimple, WhatsappLogo, LinkedinLogo, InstagramLogo, XLogo, YoutubeLogo, FacebookLogo, ArrowRight, ArrowUpRight, CaretDown, List, X, Check, Plus, Minus, Download, FilePdf, etc.).
- Verify every icon name against the installed Phosphor version when building the registry (a TS error will catch typos).
- The CMS icon picker shows only registry icons (searchable). Rendering uses the registry → only those icons are bundled.
- Server components import from `@phosphor-icons/react/dist/ssr`.

## 7. Imagery

- Real photos supplied by the client. Until then every slot renders a `MediaFrame` at its correct ratio with a "Photo required" chip and the brief naming the exact shot (D-034), so the frames double as the client's shot list and nothing reflows when the files arrive.
- Treatment: consistent crop ratios (16:9 heroes, 4:3 cards, 3:4 portraits), slight desaturation (CSS `filter: saturate(0.9)`) for cohesion; no colour overlays except ink for text legibility.
- Flags: small, rectangular, with country code in mono — not emoji flags.

## 8. Motion (Motion / `motion/react`)

Principles: motion explains hierarchy and state — it never delays reading.

- Use `LazyMotion features={domAnimation}` + `m.*` components; wrap in `MotionConfig reducedMotion="user"`.
- Allowed: fade + 12–24 px rise on first viewport entry (`whileInView`, `once: true`, `amount: 0.2`), stagger 40–60 ms for lists (max 6 staggered items, rest appear together), count-up on stats (≤ 1.2 s), hero slide crossfade (520 ms), dropdown/drawer/dialog transitions (160–280 ms), accordion height, button arrow nudge, layout transitions for tabs/filters.
- Banned: parallax on text, scroll-jacking, continuous floating/bobbing elements, rotating elements, animations > 700 ms, animating layout-affecting properties (only `transform`/`opacity`).
- Above-the-fold content is visible without JS (no opacity-0 initial state for the hero headline/LCP element).
- Client islands only: `Reveal`, `Stagger`, `CountUp`, `HeroSlider`, `Marquee`, `Lightbox`, `MobileNav`. Section components stay Server Components and wrap children in these islands.

## 9. Accessibility (WCAG 2.2 AA)

- Contrast ≥ 4.5:1 text, ≥ 3:1 UI; brand colour inputs in settings are rejected if they fail against paper/ink.
- Visible focus ring (2 px brand + 2 px offset) on everything interactive.
- Skip link, landmarks, `aria-current` in nav, `aria-expanded` on menus/accordions, dialog focus trap + return focus, lightbox keyboard controls.
- Target size ≥ 24×24 (prefer 44×44 on mobile).
- Sliders/carousels: pause control, no auto-advance when reduced motion, all slides reachable by keyboard.
- Forms: labels, `aria-describedby` for help/errors, error summary on submit.

## 10. Admin look

Same fonts; neutral paper/ink palette, brand colour only for primary actions and active nav. Dense tables (40 px rows), 1px rules, no illustrations. It should feel like a precise tool, not a template dashboard.

## 11. Deliverable in Phase 1

A dev-only route `/_styleguide` (404 in production) showing tokens, type scale, buttons, form fields, cards, icons, motion samples and every section variant with fixture data. Screenshots of it are attached to the phase review.
