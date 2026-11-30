---
name: tiam-portfolio-design
description: Guidelines and patterns for designing and updating Tiam Designs hardware, UX/IxD, HCI, and industrial design portfolio pages.
---

# Tiam Designs Portfolio Design System

Use this workspace skill when updating pages, adding project case studies, or styling components on `tiamdesigns.com`.

## 1. Brand & Aesthetic
- **Look:** Warm, technical workshop — cool grey paper (`#ebedf0`) by default, dark charcoal (`#12161f`) in dark mode, sage actions, terracotta highlights, 45° chamfered corners (never rounded), and hard unblurred offset shadows.
- **Lockup:** Live-text `TIAM // DESIGNS` (`Inter 800` + `JetBrains Mono 700` at equal type size, mark at `1.6×` type size, slashes in `terracotta`). No glows, gradients, or skews.
- **Positioning:** Balance **UX, IxD, Industrial Design, HCI** (user research, ergonomics, usability testing, journey mapping, Figma prototypes, physical interaction) alongside **Electrical Engineering** (PCBs, KiCad, embedded C/C++, firmware, digital logic/Verilog).

## 2. Color Tokens (Light Default + `[data-theme="dark"]`)
- **Light (`:root`):**
  - `--bg`: `#ebedf0`, `--bg-subtle`: `#f4f5f7`, `--surface`: `#ffffff`, `--surface-alt`: `#e1e5eb`
  - `--ink`: `#12161f`, `--ink-strong`: `#090a0d`, `--muted`: `#4e5564`, `--muted-alt`: `#5f6676`
  - `--sage`: `#4d7030`, `--on-sage`: `#ffffff`, `--terracotta`: `#ad4314`, `--cyan`: `#1e7d91`, `--crimson`: `#b32a28`
  - `--border-bold`: `#12161f`, `--shadow-hard`: `4px 4px 0 #12161f`
- **Dark (`[data-theme="dark"]` & OS dark fallback):**
  - `--bg`: `#12161f`, `--bg-subtle`: `#171c27`, `--surface`: `#1e2430`, `--surface-alt`: `#262d3b`
  - `--ink`: `#f6efe4`, `--ink-strong`: `#ffffff`, `--muted`: `#9aa3b2`, `--muted-alt`: `#a7afbd`
  - `--sage`: `#8bb85a`, `--on-sage`: `#12161f`, `--terracotta`: `#e58a5e`, `--cyan`: `#5fb3c4`, `--crimson`: `#ef7a72`
  - `--border-bold`: `#f6efe4`, `--card-shadow`: `none` (the cream `border-bold` frame carries card edges in dark mode).

## 3. Typography & Layout
- **Fonts:** `Inter` (`400, 700, 800, 900`) for headings/body and `JetBrains Mono` (`400, 700, 800`) for eyebrows, buttons, tags, and code.
- **Section titles:** Mono eyebrow (`01 // 08` for real case-study sequences; plain word for unrelated home sections) over an uppercase `Inter 800` `<h2>` of **4 words or fewer** with a trailing `2px` rule.
- **Container:** `--container: 1200px`, `--header-max: 960px`, `--space-section: 80px`, `--border-width: 2px`.

## 4. Chamfer Geometry, Outlines & Image Rules
- **Two-Layer Chamfer Frame (Mandatory for outlined or shadowed chamfer boxes):**
  - Never combine CSS `border` or `box-shadow` directly on an element with `clip-path` — `clip-path` slices away rectangular borders on the 45° diagonals and cuts off `box-shadow`.
  - Instead, set `position: relative; isolation: isolate;` on the host element with `filter: var(--card-shadow)`, place the outer border on `::after` (`inset: 0; background: var(--border-bold); clip-path: var(--chamfer-*); z-index: -2;`) and the inner face on `::before` or an inner wrapper (`inset: 2px; clip-path: var(--chamfer-*-inner);`).
  - Use `c - 1.17px` for `2px` inner chamfer polygon cuts (`4.83px`, `8.83px`, `12.83px`) and `c - 0.59px` (`5.41px`) for `1px` frames so diagonal borders stay uniform around every corner.
- **Full-Bleed Images:**
  - Card thumbnails and hero project cards must use `object-fit: cover` inside chamfered inner containers so there is zero white letterbox blank space.
  - Diagrams, graphs, and mobile UI captures use `aspect-ratio: auto` so their frames hug natural proportions with no dead gaps.
- **Motion & Glows:** Snappy curve `cubic-bezier(0.05, 0.9, 0.2, 1)` (`120ms` / `180ms` / `300ms`), respecting `prefers-reduced-motion`. No glows, halos, or soft shadows (only `--shadow-header` uses soft blur).

## 5. Voice & Writing
- Write like an engineer explaining their work to a peer: plain, specific, first-person, with real numbers and part names.
- Keep project cards to 1–2 sentences + outcome; keep bullets scannable (1 line where possible).
- Avoid AI-sounding patterns: negative parallelism ("not X, but Y"), dramatic reframes ("Here's the thing"), padded lists of three, buzzword inflation ("bare-metal" for Arduino), and exclamation marks or emoji in headings.
- Always encode spaces as `%20` in `srcset` attributes and include `&nbsp;` where needed to prevent single-word orphans.
