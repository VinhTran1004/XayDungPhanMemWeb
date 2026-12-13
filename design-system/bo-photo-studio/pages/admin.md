# Admin Dashboard Page Design Override

> **Inherits from:** `design-system/bo-photo-studio/MASTER.md`
> **Page:** Studio Operations Console (`AdminView.jsx`)
> **Layout Mode:** App-Shell Dashboard (`--density 8`, tight 8–24px operational spacing, hairline surfaces, zero glassmorphism blur clutter)

---

## Visual Direction

Warm Editorial Linen meets Precision Studio Operations Console:
- **Left Navigation Rail (`264px` desktop, slide-over drawer `< 1024px`)**: Deep Botanical Avocado (`--brand-primary` `#2E4A24`) with crisp dark-surface hairline dividers, grouped navigation sections (`Vận hành`, `Danh mục & Nhân sự`, `Tài chính`), white active pill with warm brass indicator dot, and live tabular count pills.
- **Sticky Topbar (`64px`)**: Clean `#FFFFFF` surface with `1px solid var(--border-subtle)` hairline, mobile menu button (`44×44px`), active section breadcrumb, live refresh button (with spin state while loading), pending-deposit alert trigger, and admin profile pill displaying the actual user initial.
- **Content Canvas**: Warm Cotton Paper (`--bg-canvas` `#F9F6F0`), max content width `1440px`, generous breathing room around high-density data cards.

---

## Component & Data-Viz Overrides

### KPI Metric Cards (4-Column Bento Row)
- `background: var(--bg-surface)`, `1px solid var(--border-subtle)`, `border-radius: var(--radius-md)`, top 3px semantic accent bar (`--brand-primary`, `--status-warning`, `--status-info`, `--accent-warm`).
- Tabular figures (`--font-sans` + `.tabular-nums`) for all VND totals and counts.
- Always show **real** calculated values (never hardcoded fallback numbers).
- Action links are semantic `<button type="button">` elements (never clickable `<div>`).

### Data-Driven Analytics Row
- **6-Month Revenue Area Chart**: Computed dynamically from actual bookings/payments across the last 6 months, with dynamic Y-axis ticks, smooth area fill, interactive `<title>` tooltips on data points, and empty-state note when revenue is 0.
- **Service/Package Distribution Donut Chart**: Multi-segment SVG donut computed from actual booking counts by package/concept, with center total count and color-coded legend showing both count and percentage (never relying on color alone).

### Data Tables & Filter Toolbars
- Wrapped in `.admin-table-scroll` (`overflow-x: auto`) so narrow viewports never break page layout.
- Sticky `th` headers on `--bg-surface-subtle`, uppercase `0.74rem` tracking, `tabular-nums` for IDs, VND prices, and dates.
- Empty states with Lucide icon + clear Vietnamese guidance when a table or filter has 0 records.
- Every icon-only button (`Edit`, `Trash2`, `RefreshCw`, `Bell`) includes an explicit `aria-label` and `min-width/height: 32px` (tables) or `44px` (topbar/modals).

### Modals
- `role="dialog" aria-modal="true"`, Escape-to-close keyboard support, warm darkroom backdrop (`rgba(27, 25, 23, 0.56)`), `44×44px` close button, consistent header/body/footer rhythm.

---

## Accessibility & Anti-Pattern Guards
- Zero emoji icons anywhere (replace `👑`, `📸`, `👤` with Lucide `ShieldCheck`, `Camera`, `User`).
- Zero raw hex sprawl in `admin.css` — reference `index.css` custom properties.
- Full `:focus-visible` outlines on dark sidebar buttons (`#FAF7F2`) and light surface controls (`--brand-primary`).
- `prefers-reduced-motion: reduce` disables spin/transition animations.
