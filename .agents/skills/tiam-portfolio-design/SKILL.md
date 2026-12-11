---
name: tiam-portfolio-design
description: Guidelines and patterns for designing and updating Tiam Designs hardware, UX/IxD, HCI, and industrial design portfolio pages.
---

# Tiam Designs Portfolio Design System

Use this workspace skill when updating pages, adding project case studies, or styling components on `tiamdesigns.com`.

## 1. Brand & Aesthetic
- **Look:** Warm, precision-machined hardware workshop — cool grey paper (`#ebedf0`) by default, dark charcoal (`#12161f`) in dark mode, monochrome ink/frost surfaces with terracotta as the single brand accent (no green), 45° chamfered corners (never rounded), frosted glassmorphism outer bezels, contrasting dark-smoked inset spec panels, and a screwed-together structural chassis with vertical rails and hex socket fasteners.
- **Lockup:** Live-text `TIAM // DESIGNS` (`Inter 800` + `JetBrains Mono 700` at equal type size, mark at `1.6×` type size, slashes in `terracotta`). No glows, gradients, or skews.
- **Positioning:** Balance **UX, IxD, Industrial Design, HCI** (user research, ergonomics, usability testing, journey mapping, Figma prototypes, physical interaction) alongside **Electrical Engineering** (PCBs, KiCad, embedded C/C++, firmware, digital logic/Verilog).

## 2. Color Tokens (Light Default + `[data-theme="dark"]`)
- **Light (`:root`):**
  - `--bg`: `#ebedf0`, `--bg-subtle`: `#f4f5f7`, `--surface`: `#ffffff`, `--surface-alt`: `#e1e5eb`
  - `--ink`: `#12161f`, `--ink-strong`: `#090a0d`, `--muted`: `#4e5564`, `--muted-alt`: `#5f6676`
  - `--terracotta` (`--accent`): `#e45a1e` (unified orange shared across light & dark modes), `--terracotta-hover`: `#cc4c16`, `--on-terracotta`: `#ffffff`, `--cyan`: `#196e80`, `--crimson`: `#b32a28`
  - `--border-bold`: `#12161f`, `--shadow-hard`: `4px 4px 0 #12161f`
  - `--bezel-glass`: `rgba(18, 22, 31, 0.13)`, `--inset-panel-bg`: `rgba(68, 76, 90, 0.82)`, `--seam-line`: `rgba(18, 22, 31, 0.13)`
- **Dark (`[data-theme="dark"]`, opt-in via header toggle):**
  - `--bg`: `#12161f`, `--bg-subtle`: `#171c27`, `--surface`: `#1e2430`, `--surface-alt`: `#262d3b`
  - `--ink`: `#e6eaf0`, `--ink-strong`: `#e6eaf0`, `--muted`: `#9aa3b2`, `--muted-alt`: `#a7afbd`
  - `--terracotta` (`--accent`): `#e45a1e`, `--terracotta-hover`: `#f06d32`, `--on-terracotta`: `#ffffff`, `--cyan`: `#5fb3c4`, `--crimson`: `#ef7a72`
  - `--border-bold`: `#e6eaf0`, `--card-shadow`: `none` (frosted glass bezels + hairline rims carry card edges in dark mode).
  - `--bezel-glass`: `rgba(230, 234, 240, 0.085)`, `--inset-panel-bg`: `rgba(10, 13, 19, 0.84)`, `--seam-line`: `rgba(230, 234, 240, 0.13)`

## 3. Typography & Layout
- **Fonts:** `Inter` (`400, 700, 800, 900`) for headings/body and `JetBrains Mono` (`400, 700, 800`) for eyebrows, buttons, tags, and code.
- **Section titles:** Mono eyebrow (`01 // 08` for real case-study sequences; plain word for unrelated home sections) over an uppercase `Inter 800` `<h2>` of **4 words or fewer** with a trailing `2px` rule.
- **Container:** `--container: 1200px`, `--header-max: 960px`, `--space-section: 80px`, `--border-width: 2px`.
- **Structural Chassis:** `.section` and `.site-footer` carry unified `background-image` `2px` horizontal and vertical part-line channels (`--part-line-gap` framed by solid opaque `1px` `--part-line-edge` edges), with vertical rails at `--chassis-inset` (`max(18px, calc(50% - var(--container) / 2 - 44px))`, tightening cleanly to `18px` at `<= 1280px` and `12px` at `<= 768px` with `38px` mobile container padding), and centered `24px` machined hex socket cap screws (`--hex-fastener` rendered inside `::after` with the horizontal seam so edges stay pixel-locked without CSS-border/SVG offset, 4-quadrant continuous quarter-arcs joining straight edges into the `r='10'` pocket, inner flat-top hex ~15.5% darker than the metallic cap in both Light and Dark mode). Rails/screws remain visible across desktop, tablet, and mobile inside content margins, while `.hero` sections and `.hero + .section::after` omit screws so they never overlap `.hazard-ribbon`.
- **Project Hero Backgrounds:** Each case-study hero carries a dedicated inline `<svg class="hero-bg-svg" aria-hidden="true">` driven by `initHeroBgMotion()` in `main.js` (with slow CSS fallback animations), featuring weighted-inertia irregular speed and direction reversals plus independent subtle radial expand/contract breathing, disabled via `prefersReducedMotion()` and `.hero-bg-svg *` under `prefers-reduced-motion: reduce`.

## 4. Chamfer Geometry, Glass Bezels & Image Rules
- **Double-Bezel Chamfer Shell & Concentric Geometry:**
  - Cards, panels, `<figure>` containers, forms, and the 3D viewer use an outer delicate satin-frosted translucent glassmorphism collar (`--bezel-pad: 7px`, `--chamfer-xl` 18px outer cut, `backdrop-filter: blur(8px..14px)` + light grain texture + complete 8-sided 1px `--chamfer-xl-hairline` rim) wrapping a concentric `--chamfer-lg` (14px) flat inner surface card (`18 - 0.5858 * 7 = 13.9px ≈ 14px`) with zero resting inner dark outline so the inner surface and glass bezel sit on one flush plane. On hover/focus, `.project-card` emits a pulsing orange backlit glow (`projectCardGlowPulse`, with a static fallback under `prefers-reduced-motion: reduce`) and stays stationary so the corner reticle aligns cleanly; `.hero-work-item` and `<figure>` cards emit a soft orange backlit glow directly from the inner card edge diffused behind the frosted glass collar and stay stationary on hover.
  - Never combine `filter: drop-shadow(...)` on an ancestor with `backdrop-filter: blur(...)` inside it — CSS filter creates a backdrop root that disables blur. Keep `--shadow-hard` for primary action buttons.
  - Flagship cards (`.project-card-spec` inside `.project-card` and `.highlight-card .tech-list`) house a contrasting smoked chamfered inset internal card (`--inset-panel-bg`, `--chamfer-md`), while secondary info panels (`.course-item-list`, `.skill-list`) use `--inset-subtle-bg`.
  - Home `.hero-visual` and `.projects-frame` render 45° chamfered reticle SVG corner brackets (`.hero-reticle` and `.projects-reticle`) that frame the grid at rest and smoothly glide via `translate3d` (`bindReticle()`) to bracket whichever card is hovered or focused; `.hero-3d-visual` uses matching `28px` 45° chamfered corner brackets.
- **Two-Layer Chamfer Frame (For solid bordered chamfer elements without glass bezels):**
  - Never combine CSS `border` or `box-shadow` directly on an element with `clip-path` — `clip-path` slices away rectangular borders on the 45° diagonals and cuts off `box-shadow`.
  - Instead, set `position: relative; isolation: isolate;` on the host element, place the outer border on `::after`, and the inner face on `::before` or an inner wrapper. Use `c - 1.17px` for `2px` inner chamfer cuts (`4.83px`, `8.83px`, `12.83px`) and `c - 0.59px` (`5.41px`) for `1px` frames.
- **Full-Bleed Images:**
  - Card thumbnails, `.project-card`, `.project-hero-media`, and `<figure>` media wells sit flush to the inner card edge (`--chamfer-lg-top`, `border-bottom: 1px solid var(--border-subtle)`) with `object-fit: cover` and no inner black box outline, meeting the caption (`--chamfer-lg-bottom`) seamlessly inside one unified inner card. Use `.img-matte` on `<picture>` for transparent or white-background CAD renders/drawings so they sit on crisp `--paper` at full native brightness with no dimming overlay.
  - Diagrams, graphs, and mobile UI captures use `aspect-ratio: auto` so their frames hug natural proportions with no dead gaps.
- **Motion & Glows:** Snappy curve `cubic-bezier(0.05, 0.9, 0.2, 1)` (`120ms` / `180ms` / `300ms`), respecting `prefers-reduced-motion`. Interactive double-bezel cards may emit a soft backlit inner-rim terracotta glow diffused behind the frosted glass collar; avoid external halos on text or solid buttons (only `--shadow-header` uses soft blur).

## 5. Voice & Writing
- Write like an engineer explaining their work to a peer: plain, specific, first-person, with real numbers and part names.
- Keep project cards to 1–2 sentences + outcome; keep bullets scannable (1 line where possible).
- Avoid AI-sounding patterns: negative parallelism ("not X, but Y"), dramatic reframes ("Here's the thing"), padded lists of three, buzzword inflation ("bare-metal" for Arduino), and exclamation marks or emoji in headings.
- Always encode spaces as `%20` in `srcset` attributes and include `&nbsp;` where needed to prevent single-word orphans.
