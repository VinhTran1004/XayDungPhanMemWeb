# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/bo-photo-studio/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Bơ Photo Studio
**Generated:** 2026-12-07
**Category:** Photography Studio · Editorial Portfolio & Appointment Booking
**Visual Direction:** Warm Editorial Linen & Darkroom Craft (Vietnamese Boutique Photography Studio — tactile cotton paper surfaces, deep avocado botanical primary, aged studio brass accents, espresso ink typography, zero AI-slop gradients or glassmorphism clutter).

---

## Global Rules

### Color Palette

Every surface/text pairing meets or exceeds WCAG 2.1 AA contrast (`>= 4.5:1` for normal text, `>= 3:1` for large text & UI borders). Do not hardcode raw hex values inside page components — always reference these CSS custom properties.

#### Surfaces & Neutrals
| Role | Hex | CSS Variable | Legacy Alias | Usage |
|------|-----|--------------|--------------|-------|
| Canvas Background | `#F9F6F0` | `--bg-canvas` | `--bg-body` | Page background (warm cotton paper) |
| Primary Surface | `#FFFFFF` | `--bg-surface` | `--bg-card` | Gallery matte cards, modals, inputs |
| Subtle Surface | `#F2ECE1` | `--bg-surface-subtle` | `--bg-surface-elevated` | Tonal section bands, inset callouts, pill tracks |
| Hover Surface | `#EFE8DA` | `--bg-surface-hover` | `--bg-card-hover` | Interactive row / chip hover fill |
| Darkroom Surface | `#1B1917` | `--bg-darkroom` | — | Editorial contrast bands, lightbox, studio footer |
| Darkroom Elevated | `#262320` | `--bg-darkroom-elevated` | — | Elevated cards / buttons on darkroom surfaces |

#### Typography / Ink
| Role | Hex | CSS Variable | Legacy Alias | Contrast on Canvas |
|------|-----|--------------|--------------|--------------------|
| Primary Ink | `#1C1917` | `--text-primary` | `--text-main` | 15.8:1 (AAA) |
| Secondary Ink | `#575049` | `--text-secondary` | `--text-muted` | 7.3:1 (AAA) |
| Tertiary Ink | `#736A61` | `--text-tertiary` | `--text-dim` | 4.8:1 (AA) |
| On Dark Primary | `#FAF7F2` | `--text-on-dark` | — | 16.4:1 on Darkroom |
| On Dark Muted | `#C8C0B6` | `--text-on-dark-muted` | — | 8.5:1 on Darkroom |

#### Brand, Accent & Borders
| Role | Hex | CSS Variable | Legacy Alias | Usage |
|------|-----|--------------|--------------|-------|
| Brand Primary | `#2E4A24` | `--brand-primary` | `--gold-primary` | Primary CTAs, active indicators, brand mark (9.6:1 with `#FFF`) |
| Brand Hover | `#21371A` | `--brand-primary-hover` | `--gold-dark` | Hover / pressed primary CTA |
| Brand Light | `#446B36` | `--brand-primary-light` | `--gold-light` | Secondary botanical emphasis |
| Brand Soft Wash | `#EDF3EA` | `--brand-primary-soft` | — | Active nav states, selected pill fill |
| Brand Hairline | `#C7D8C0` | `--brand-primary-border` | — | Selected card / sage badge border |
| Warm Brass Accent | `#9A6332` | `--accent-warm` | — | Editorial kickers, featured highlights, metadata icons |
| Warm Brass Soft | `#F7EFE5` | `--accent-warm-soft` | — | Subtle parchment badges, outfit suggestion callouts |
| Border Subtle | `#E6DDD0` | `--border-subtle` | `--border-subtle` | Default card & section 1px hairline |
| Border Medium | `#D5C8B6` | `--border-medium` | `--border-medium` | Form inputs, secondary buttons, dividers |
| Border Strong | `#B8A792` | `--border-strong` | `--border-gold` | Active / hovered editorial frames |
| Focus Ring | `rgba(46, 74, 36, 0.28)` | `--focus-ring` | `--gold-glow` | Keyboard & input focus halo |

#### Semantic Status
| Status | Foreground | Background | Border | Legacy Alias |
|--------|------------|------------|--------|--------------|
| Success | `--status-success` (`#166534`) | `--status-success-bg` (`#ECFDF3`) | `--status-success-border` (`#BBF7D0`) | `--emerald-success` |
| Warning | `--status-warning` (`#9A5508`) | `--status-warning-bg` (`#FEF9EC`) | `--status-warning-border` (`#FDE68A`) | `--amber-warning` |
| Danger | `--status-danger` (`#B42336`) | `--status-danger-bg` (`#FEF2F2`) | `--status-danger-border` (`#FECDD3`) | `--rose-accent` |
| Info | `--status-info` (`#0E6BA8`) | `--status-info-bg` (`#F0F8FF`) | `--status-info-border` (`#BAE6FD`) | `--sky-blue` |

---

### Typography

Curated triple stack optimized for Vietnamese diacritics and fine-art photography editorial layouts:

- **Display / Editorial Serif (`--font-serif` / `--font-display`):** `'Playfair Display', Georgia, 'Times New Roman', serif`
  - Used for page heroes, section headings (`h1`, `h2`, `h3`), italic editorial highlights, and studio prices.
  - Line-height: `1.12–1.25`; letter-spacing: `-0.015em`; `text-wrap: balance`.
- **Body & UI Sans (`--font-sans`):** `'Be Vietnam Pro', system-ui, -apple-system, sans-serif`
  - Purpose-built for Vietnamese typography. Base `16px` (`1rem`), line-height `1.6` for prose (`max-width: 65ch`).
- **Contact-Sheet Mono (`--font-mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`
  - Used sparingly for booking codes (`BO-2026-...`), frame counters (`03 / 12`), room codes, VNPay transaction refs, and tabular prices (`.tabular-nums`).

**Google Fonts Link (loaded in `frontend/index.html` with `preconnect` + `display=swap`):**
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap"
  rel="stylesheet"
/>
```

---

### Spacing Scale

Consistent 4px/8px grid. Both numeric tokens (`--space-1`..`--space-24`) and semantic tokens (`--space-xs`..`--space-3xl`) are exposed in `index.css`.

| Token | Alias | Value | Usage |
|-------|-------|-------|-------|
| `--space-1` | `--space-xs` | `4px` / `0.25rem` | Tight inline gap |
| `--space-2` | `--space-sm` | `8px` / `0.5rem` | Icon gap, compact chip spacing |
| `--space-3` | — | `12px` / `0.75rem` | Form control gaps, button padding |
| `--space-4` | `--space-md` | `16px` / `1rem` | Standard card/grid gap |
| `--space-6` | `--space-lg` | `24px` / `1.5rem` | Card padding, grid gutters |
| `--space-8` | `--space-xl` | `32px` / `2rem` | Major panel padding, group separation |
| `--space-12` | `--space-2xl` | `48px` / `3rem` | Section header bottom margin |
| `--space-16` | `--space-3xl` | `64px` / `4rem` | Standard section vertical rhythm |
| `--space-20` | — | `80px` / `5rem` | Editorial section breathing room |
| `--space-24` | — | `96px` / `6rem` | Hero vertical spacing |

---

### Radius, Elevation & Motion

#### Border Radius
| Token | Value | Usage |
|-------|-------|-------|
| `--radius-xs` | `4px` | Frame tags, mono code chips |
| `--radius-sm` | `8px` | Buttons, inputs, thumbnails |
| `--radius-md` | `12px` | Content cards, dropdown menus |
| `--radius-lg` | `18px` | Modals, editorial showcase frames |
| `--radius-full` | `9999px` | Status badges, filter pills, avatars |

#### Shadows (Hairline-First, Warm Espresso Tint)
Prefer crisp `1px solid var(--border-subtle)` + surface tonal shift over heavy drop shadows.
- `--shadow-xs`: `0 1px 2px rgba(28, 25, 23, 0.04)`
- `--shadow-sm`: `0 2px 8px rgba(28, 25, 23, 0.05)`
- `--shadow-md`: `0 8px 24px rgba(28, 25, 23, 0.08)`
- `--shadow-lg`: `0 20px 48px rgba(28, 25, 23, 0.14)`
- `--shadow-brand`: `0 6px 18px rgba(46, 74, 36, 0.22)`

#### Motion & Layering
- `--duration-fast`: `150ms` (hovers, press, toggles)
- `--duration-base`: `220ms` (cards, dropdowns, modals)
- `--duration-slow`: `380ms` (editorial image scale)
- `--ease-out`: `cubic-bezier(0.22, 1, 0.36, 1)`
- Z-index scale: `--z-base: 0`, `--z-sticky: 80`, `--z-navbar: 100`, `--z-dropdown: 120`, `--z-modal: 200`, `--z-toast: 999`

---

## Component Conventions

### Buttons
- **`.btn-primary`**: Solid `--brand-primary` (`#2E4A24`), `#FFFFFF` text, `min-height: 44px`, `padding: 10px 22px`, `border-radius: var(--radius-sm)`, NO linear gradient. Hover darkens to `--brand-primary-hover`.
- **`.btn-secondary`**: `--bg-surface`, `1px solid var(--border-medium)`, `--text-primary`. Hover shifts to `--bg-surface-subtle` with `--border-strong`.
- **`.btn-outline-gold`**: Transparent fill, `1px solid var(--brand-primary)`, `--brand-primary` text; fills `--brand-primary` on hover.
- **`.btn-ghost`**: Transparent fill, `--text-secondary`; subtle `--bg-surface-subtle` on hover.
- **`.btn-danger`**: `--status-danger-bg`, `1px solid var(--status-danger-border)`, `--status-danger` text.
- Sizes: default (`44px`), `.btn-sm` (`44px`, compact horizontal padding), `.btn-xs` (`30px`, admin tables), `.btn-block` (`width: 100%`).

### Surfaces & Editorial Helpers
- **`.container`**: `max-width: 1240px; margin: 0 auto; padding-inline: clamp(16px, 3vw, 32px);`
- **`.studio-eyebrow`**: Small-caps editorial kicker (`0.75rem`, `letter-spacing: 0.14em`, `text-transform: uppercase`, `color: var(--accent-warm)`).
- **`.studio-card`**: `background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: var(--radius-md);`
- **`.tabular-nums`**: `font-variant-numeric: tabular-nums;` for all VND amounts, counters, dates, and steps.

### Badges
- `.badge` + `.badge-brand` (avocado sage), `.badge-gold` (warm brass parchment), `.badge-emerald`, `.badge-rose`, `.badge-sky`, `.badge-neutral`. Always include text (and optional Lucide SVG icon) — never convey status by color alone.

### Forms & Modals
- Visible `<label htmlFor="...">` above every field; `16px` input font-size to prevent mobile iOS zoom; `min-height: 46px`.
- Modals use `role="dialog" aria-modal="true"`, Escape-to-close, `44×44px` close button with `aria-label`, and warm backdrop blur (`rgba(27, 25, 23, 0.56)`).

---

## Anti-Patterns (Strictly Forbidden)

- ❌ **Emoji as UI icons** — Always use `lucide-react` SVG icons with consistent `1.75` stroke width (and `aria-hidden="true"` when beside text).
- ❌ **AI-slop visuals** — No neon/purple/indigo gradients, no generic glassmorphism floating cards over busy blobs, no identical repetitive SaaS card walls.
- ❌ **Hardcoded raw hex sprawl** — Use semantic CSS custom properties from `index.css`.
- ❌ **Invisible focus rings** — Never strip `:focus-visible`; all keyboard targets show a `2px solid var(--brand-primary)` outline.
- ❌ **Cramped touch targets** — All primary interactive buttons/controls must be at least `44×44px` on touch screens.
- ❌ **Payment branding regressions** — Payment is **VNPay ONLY** (never mention VietQR or MB Bank).
- ❌ **Breaking AdminView** — All `.admin-*` styles in `App.css` remain untouched.

---

## Pre-Delivery Checklist

- [ ] Zero emoji icons anywhere in customer UI (Lucide SVGs only)
- [ ] `cursor: pointer` on all interactive elements
- [ ] Smooth transitions (`150–250ms`) on hover/focus/active states
- [ ] WCAG AA text contrast (`>= 4.5:1`) verified across all light & darkroom surfaces
- [ ] Visible `:focus-visible` keyboard ring on every interactive control
- [ ] `prefers-reduced-motion: reduce` respected
- [ ] Responsive with zero horizontal overflow at `375px`, `768px`, `1024px`, `1440px`
- [ ] No content obscured behind sticky header (`72px`)
- [ ] Google Sign-In, Facebook OAuth, and VNPay flows preserved 100%
