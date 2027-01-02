# Responsive UI Guidelines for Small & Medium Devices

Reusable engineering rules and best practices for optimizing **PUCdesk (`Pol-F`)** across **small (`< 640px`, mobile)** and **medium (`640px–1024px`, tablet)** viewports using Next.js, Tailwind CSS, Radix/shadcn UI, and Recharts.

---

## 1. Breakpoint Strategy (Mobile-First)

- **Default (unprefixed):** Small screens (`320px–639px`). Stack vertically, use full-width controls, compact padding (`p-4`), and single-column grids (`grid-cols-1`).
- **`sm:` (`>= 640px`):** Large phones / small tablets. Allow 2-column form grids (`sm:grid-cols-2`), inline filter groups, and `sm:p-6` card padding.
- **`md:` (`>= 768px`):** Tablets. Allow 2–3 column KPI grids (`md:grid-cols-2` / `md:grid-cols-3`), side-by-side header controls, and wider dialogs.
- **`lg:` / `xl:` (`>= 1024px` / `1280px`):** Desktop multi-panel layouts (`lg:grid-cols-12`, `xl:grid-cols-4`).

---

## 2. Layout, Containers & Overflow Prevention

- **Never allow page-level horizontal scroll:** Every flex/grid child containing a table, chart, or long text must include `min-w-0` so it can shrink below its intrinsic content width.
- **Responsive page gutters:** Use `px-4 py-4 sm:px-6 sm:py-6 lg:px-8` for main page shells instead of fixed `p-8` or `px-10`.
- **Responsive card padding:** Use `p-4 sm:p-6` and `rounded-2xl sm:rounded-3xl` so content has breathing room on narrow 360px screens.
- **Page titles:** Scale headings cleanly (`text-2xl sm:text-[28px]`) so headers don't force awkward wrapping.

---

## 3. Navigation & Headers

- **Collapsible mobile navigation:** Desktop horizontal pill navs must collapse into a **mobile drawer/menu button (`lg:hidden`)** on small/medium screens, or use a horizontally scrollable pill strip (`flex overflow-x-auto whitespace-nowrap`) when space is tight.
- **Action cluster wrapping:** Header right-side controls (notifications, profile menu, centre selector) must stay `shrink-0` and never overlap the brand logo.
- **Sub-tab bars:** Use `w-full overflow-x-auto whitespace-nowrap sm:w-fit` with `shrink-0` on each tab button so 4–5 tabs never wrap into messy 2-row stacks on mobile.

---

## 4. Filter Bars, Toolbars & Search Inputs

- **Search inputs:** Never hardcode `w-72` or `w-80` without a responsive prefix. Use `w-full sm:w-64 md:w-72` so search bars span full width on mobile.
- **Filter & action rows:** Use `flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between`.
- **Primary CTA buttons:** On mobile, allow full-width or balanced 2-column button rows (`w-full sm:w-auto`) with `min-h-[40px]` touch targets.

---

## 5. Grids, KPI Cards & Charts

- **KPI cards:** Use `grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4` (or `sm:grid-cols-3` for 3-card views). Scale metric numerals (`text-2xl sm:text-[34px]`).
- **Recharts (`ResponsiveContainer`):** Always wrap chart containers in `min-w-0 w-full` and give explicit responsive height (`h-[220px] sm:h-[260px]`) so charts never clip or push grid columns wider than the viewport.

---

## 6. Data Tables on Small & Medium Screens

- **Contained horizontal scroll:** Always wrap `<table>` in `<div className="w-full overflow-x-auto">` inside a `min-w-0` container so only the table scrolls horizontally, never the whole page.
- **Compact cell padding:** Use `px-3 py-3 sm:px-4` and `whitespace-nowrap` on badges, dates, and action button groups so rows stay aligned.
- **Pagination footers:** Stack page info and Prev/Next buttons cleanly on mobile (`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`).

---

## 7. Modals, Drawers & Forms

- **Viewport-safe dialogs:** All `DialogContent` modals must include `max-h-[90vh] overflow-y-auto w-[calc(100vw-2rem)]` (or `sm:max-w-...`) so tall forms never clip off small screens or tablet landscape viewports.
- **Form grids inside modals:** Avoid bare `grid-cols-2` or `grid-cols-3` without mobile fallback. Use `grid-cols-1 sm:grid-cols-2` (or `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) so inputs remain wide enough to type comfortably on 360px phones.
- **Modal footers:** Stack or right-align cleanly (`flex-col-reverse gap-2 sm:flex-row sm:justify-end`).

---

## 8. Touch Targets & Accessibility

- Minimum interactive target height: `h-10` (`40px`) or `min-h-[40px]` for primary buttons, selects, and inputs; `h-8 w-8` / `h-9 w-9` minimum for icon buttons.
- Preserve `aria-label` on icon-only mobile menu toggles and action buttons.
- Avoid `hover:`-only critical interactions; ensure tap/click triggers work on touch devices.
