# 09 — Design System (Unslop)

> **Current design: D-166 and, for the sections, D-167 (2026-12-28).** Where the colours, type, header or radii below differ from D-166, D-166 wins; the tokens that ship are in `src/styles/globals.css`.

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

## 1a. The reference vocabulary (D-078)

Phase 3.6 took the visual language of two captures the owner supplied — the
VikingLab "Recrute" staffing template — with the sections and their order
unchanged. **Nothing is copied from them**: no text, no image, no icon, no line
of code, the same rule this project applies to amcoenterprise.com.

Six devices, built once and inherited by every section:

| Device | Where | Component |
|---|---|---|
| **Pill eyebrow** | above every section title | `PillEyebrow` in `Heading` |
| **Icon chip** | service cards, feature rows, contact cards — and nowhere else | `IconChip` |
| **Photo caption** | a photograph with a solid brand block across its lower-left corner and a round arrow opposite: corridors, categories, blog posts | `PhotoCaption` |
| **Round controls** | slider arrows, back to top | `SliderRail`, `ScrollTop` |
| **The step tag** | a solid brand `Step 01` across the top edge of a process card | `process-steps` |
| **Overlap** | the stat cards straddle the foot of the hero; the header floats on it | `stats`, `Header` |

Three things the references do that this site does **not**, each for a reason
that is not taste: no star ratings on testimonials (nobody has rated us, and
`08 §A4` bans Review markup on self-hosted quotes), no second accent colour
(brand green does what their orange does), and no uppercase tracked labels
(D-029).

## 2. Anti-slop rules (hard bans)

- No purple/blue/pink gradients, no gradient text, no mesh/blob backgrounds, no glassmorphism, no neon glows.
- No emoji as icons. No "sparkles" icons. ~~No icon-in-a-pastel-circle grid repeated on every section.~~ **Amended by D-078**: the chip is allowed on service cards, feature rows and contact cards. The repetition is still banned — it never becomes the whole content of a section, and it appears on three kinds of thing, not on all 27.
- No centred hero with a gradient headline and two pill buttons as the default.
- ~~No `rounded-3xl` floating cards with large soft shadows.~~ **Amended by D-078**: cards carry `--shadow-card` and radius 16. The part of the ban that still holds is the part it was about — radius 16, not 24; a small neutral shadow, never a glow; and no lift on hover.
- No identical 3-card grids section after section — vary layouts: split, list, table-like rows, horizontal timeline, logo marquee, stacked documents.
- No fake UI chrome, no 3D illustrations, no stock "handshake" or "people in suits pointing at screens" images.
- No filler copy. Banned words in UI copy and fixtures: _elevate, seamless, unlock, unleash, empower, cutting-edge, revolutionize, game-changer, next-level, world-class, synergy, leverage, delve, tapestry, journey (as metaphor), in today's fast-paced world, look no further, we've got you covered_. Prefer concrete facts: numbers, places, trades, licence IDs, time frames.
- No placeholder "Lorem ipsum" shipped; fixtures use realistic, specific placeholder copy.
- No animation for its own sake (see §8).

## 3. Tokens (Tailwind v4 `@theme` in `src/styles/globals.css`)

Brand colours are editable in Settings → Branding (primary + accent only, contrast-checked). Everything else is fixed.

```css
@theme {
  /* neutrals — near-neutral, not tinted toward the brand (D-066) */
  --color-paper:   #fcfcfb;  /* page background — ink 17.40:1 */
  --color-paper-2: #f1f3f1;  /* the muted step — ink 16.02:1 */
  --color-ink:     #14181a;  /* primary text */
  --color-ink-2:   #495056;  /* secondary — 7.97:1 / 7.34:1 */
  --color-ink-3:   #5f676c;  /* meta, captions — 5.61:1 / 5.17:1 */
  --color-rule:    #e3e6e4;  /* hairlines, never text */

  /* brand — one value per surface, each measured (D-020, D-036, D-039) */
  --color-brand-band:    #07442a;  /* full-colour sections and footer; white 11.23:1 */
  --color-brand:         #0a7d43;  /* fills, borders, focus ring */
  --color-brand-bright:  #00a455;  /* the logo green — fills and graphics only */
  --color-brand-deep:    #066435;  /* brand as TEXT on light surfaces — 6.64:1+ */
  --color-brand-on-band: #4cc38a;  /* brand as TEXT on the band — 5.07:1 */
  --color-brand-ink:     #ffffff;

  /* accent — the logo blue, for data and the route map */
  --color-accent:        #1a7093;  /* 5.55:1 white-on-it */
  --color-accent-bright: #29a8da;  /* graphics */
  --color-accent-deep:   #15607e;  /* text on a tint — 5.74:1 */

  /* status */
  --color-success: #16733c;
  --color-warning: #8a5a00;
  --color-danger:  #b4232a;

  /* type (D-033) */
  --font-display: var(--font-sans-family), ui-sans-serif, system-ui, sans-serif;
  --font-sans:    var(--font-sans-family), ui-sans-serif, system-ui, sans-serif;
  --font-mono:    var(--font-plex-mono), ui-monospace, monospace;

  /* radius — softened from the original architectural scale (D-037) */
  --radius-xs: 4px;   --radius-sm: 8px;   --radius-md: 12px;
  --radius-lg: 16px;  --radius-xl: 20px;

  /* elevation — neutral, soft, small. No glows, no coloured shadows. */
  --shadow-card:       0 1px 2px rgb(22 32 26 / 0.04);
  --shadow-card-hover: 0 2px 4px rgb(22 32 26 / 0.05), 0 8px 20px rgb(22 32 26 / 0.07);

  /* motion */
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 160ms;  --dur-base: 280ms;  --dur-slow: 520ms;
}
```

**The neutrals carry no brand colour (D-066).** They were tinted green (D-037); with the deep band used seven times down the home page, the result was a page where everything was slightly green and the band read as nothing in particular. The band is now the only green surface, which is what makes it mean something. Beige is not the alternative — that was the pre-D-037 palette and it read as classic.

**A brand colour is not one value — it is one per surface.** `brand-deep` on light, `brand-on-band` on the band, `brand`/`brand-bright` for fills and graphics. The logo green is only 3.45:1 against the band, so it cannot carry text on its own brand colour. Every pairing is asserted in `tests/unit/contrast.test.ts`.

Every pairing above is asserted in `tests/unit/contrast.test.ts`, so a token edit
that breaks WCAG AA fails the build. Brand colours stay editable in Settings →
Branding and are validated with the same `src/lib/contrast.ts` helpers.

Fonts: **IBM Plex Sans** 400/500/600 + **IBM Plex Mono** 500, both via `next/font/google` with `display: "swap"` (D-065, superseding the Inter choice in D-033). One type system, drawn for technical documents, which is what the Manifest direction is about. Inter was the default face of every AI-generated site on the web and the finished pages read that way; Plex is still corporate — what D-033 asked for when it rejected Archivo — but it is a choice rather than a default. Weights stop at 600: `unslop` bans 700–900 headings and hierarchy comes from size and colour. (Plex Sans is not variable on Google Fonts, so the weights are listed. Noted from the Archivo attempt, still true: `next/font` rejects `axes` alongside an explicit `weight` list.)

### Type scale (fluid, `clamp`)

| Token | Use | Size |
|---|---|---|
| `display-xl` | Home hero | clamp(2.75rem, 5.2vw, 4.5rem), 600, tracking -0.02em, line-height 1.04 |
| `display-lg` | Page hero | clamp(2.125rem, 3.8vw, 3.25rem), 600, tracking -0.016em |
| `h2` | Section titles | clamp(1.5rem, 2.2vw, 2rem), 600, tracking -0.01em |
| `h3` | Cards, steps | clamp(1.1875rem, 1.5vw, 1.375rem), 500 |
| `body-lg` | Intros | 1.125rem / 1.65 |
| `body` | Default | 1rem / 1.6 |
| `label` | Eyebrows, interface labels | 0.75rem mono, **sentence case**, tracking 0.04em (D-029) |
| `code` | Airport codes, licence and reference numbers | 0.75rem mono, uppercase, tracking 0.08em — uppercase because the data is written that way (D-029) |

Max text measure 68ch.

### Spacing & grid

- 4 px base. Section vertical rhythm has four steps, because one step for every section gives a long page the rhythm of a metronome: `spacious` (`py-24 md:py-36`) for the one or two sections a page is about, `default` (`py-16 md:py-24`), `compact` (`py-10 md:py-14`) for strips and rails, and the `none-*` variants where two sections meet.
- Container: max 1280 px, 12-column grid, gutters 24 px (16 px mobile).
- Breakpoints: 360 (min supported), 640, 768, 1024, 1280, 1536.

## 4. Section themes

`default` (paper), `muted` (paper-2), `inverse` (the deep green brand band, paper text — hero, corridors, CTA bands and the footer). Never more than two inverse sections in a row. Muted text on the band has a floor of `paper/70`; anything lighter fails AA there (D-039).

## 5. Signature components

| Component | Design notes |
|---|---|
| **Header** | Paper background, hairline bottom border on scroll, logo left, menu centre-left, CTAs right (primary filled brand, secondary outline). Services opens a 2-column panel with Phosphor duotone icon + one-line description. Mobile: full-screen drawer, large tap targets, CTAs pinned bottom. |
| **Header** (second row) | On a page with a hero it **floats on the photograph** (D-079): the green utility strip stays opaque at the top, the nav becomes a rounded paper bar on the picture, and it goes solid and full width once scrolled past. Which pages those are is decided in CSS by `body:has(main [data-hero])`, not by the component. |
| **Hero slider** | From `md`: full-bleed photograph with a scrim behind the text column only, so the picture stays visible (D-048). Below `md`: the photograph is a band above a solid text block, because a phone-width hero has no room for both. Left-aligned headline, eyebrow with route code (`DAC → DOH`), slide index as `01 / 03`, progress line instead of dots. Respect reduced motion (no autoplay). A flat tint over the whole image is what this replaced — it read as a plain green panel. |
| **Stats ("manifest strip")** | White cards that **straddle the foot of the hero** from `lg` up (D-080), lifted with a negative margin rather than positioned absolutely. Numbers in display font, labels in mono, every figure present in the HTML with count-up only visual. Below `lg` they sit under the hero: two cards half-overlapping a phone-height hero would cover the slide copy. |
| **Card grid** | Cards are bordered (1px rule), square-ish (radius-sm), hover = border colour → brand + arrow nudge. Image cards: image top with 4:3 ratio, optional accent tag (`EXCLUSIVE`) in mono. |
| **Process steps** | Horizontal timeline on desktop with numbered "ticket stubs" (`STEP 01`) connected by a dashed rule; vertical on mobile. |
| **Route network** | Simplified SVG map or abstract arcs from Dhaka to destination cities; list variant shows country rows like a departures board (country, cities, since-year). |
| **Logo wall** | Grayscale logos, colour on hover; marquee variant uses CSS animation (pauses on hover/focus, disabled for reduced motion). |
| **Testimonials** | **Three cards that slide** (D-073) on a natively scrolling, snapping track — three at `lg`, two at `sm`, one below. Quote, hairline, name and role. No star ratings. |
| **Document gallery** | Documents displayed like papers on a desk: white frame, subtle 1px border, slight paper shadow (the only shadow allowed), caption with issuer + number in mono; click → lightbox with zoom. |
| **CTA band** | Inverse or brand background, one sentence, max two buttons; never a gradient. |
| **Forms** | Labels above fields, 48 px fields, clear error text below field, required marker `*`, helper text muted; multi-step form shows a numbered step rail. |
| **Footer** | Inverse. An identity block twice the width of a link column leads (logo, what the company does, social), the four link columns sit beside it, then head office and contact details in their own row, then copyright and the legal links (D-074). The address comes from settings, never written twice. The company-profile document card lands when the client supplies the PDF. |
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
- **Parallax on photographs** — the hero's picture and any section background, through `ParallaxLayer` / `ParallaxFrame`. Transform only, oversized so no edge shows, nothing at all under reduced motion. `09` banned parallax outright; the owner asked for it, and the ban it keeps is the one that matters: **never on text**.
- Banned: parallax on text, scroll-jacking, continuous floating/bobbing elements, rotating elements, animations > 700 ms, animating layout-affecting properties (only `transform`/`opacity`).
- **No content is ever hidden waiting for a script.** `Reveal` arms itself after mount and only for elements still below the fold, so the server HTML carries no `opacity: 0`, nothing already on screen is touched, and reduced motion arms nothing at all (D-047). Two earlier attempts broke this and left whole sections blank; three e2e cases now hold it — reduced motion, scripts disabled, and a full scroll of the page.
- Client islands only: `Reveal`, `Stagger`, `CountUp`, `Carousel`, `TrackCarousel`, `GrowRule`, `ParallaxLayer`, `ParallaxFrame`, `Marquee`, `Lightbox`, `MobileNav`. Section components stay Server Components and pass children into these islands.
- Parallax is Motion's `useScroll`, not a CSS scroll timeline: `animation-timeline: view()` runs in Chromium only, which meant Safari and Firefox got no motion at all.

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
