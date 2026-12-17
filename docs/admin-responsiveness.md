# Admin panel responsiveness: issues and fixes

This document records the problems reported on the admin and teacher dashboard
screens, what caused them, and how they were fixed. It covers the work merged in
`cac3e3d` (responsive foundation) and `d162fb3` (mobile and theme polish).

The target devices were small phones starting at **320px wide**, up to tablets
and desktop. All changes are scoped to the admin shell (`.adm-shell`) except the
shared topbar switcher, so the student experience is untouched.

---

## 1. Buttons looked cramped and broken at 320px

**Reported:** On 320px devices the admin buttons did not look good. Labels were
squeezed, tap targets were too short, and button rows felt crowded.

**Cause:** The admin pages carried layout rules as inline styles. Inline styles
always beat stylesheet media queries, so the mobile rules could not shrink or
restack the controls. The module navigation was also kept in a tight two-column
row at the narrowest width, which forced text to wrap inside small chips.

**Fix:**
- Moved the layout-only inline styles into classes in `webapp/src/styles/admin.css`
  so media queries can take effect.
- At **360px and below**, the module nav becomes a single column with 46px tall,
  left-aligned rows instead of a cramped two-column grid.
- At **540px and below**, modal and form action buttons stack to full width, and
  primary actions keep a minimum 44px touch height.
- Small (`btn.small`) and table action buttons get their own compact sizes at
  narrow widths so they stay readable without overflowing.

## 2. Teacher dashboard topbar buttons wrapped and lost spacing

**Reported:** The teacher dashboard navigation buttons (`Student View`,
`Admin Panel`, theme toggle, avatar) wrapped onto extra lines or crowded each
other on phones.

**Cause:** `.tch-nav-switcher` was allowed to wrap freely and had no phone-specific
spacing. The full labels (`Student View`, `Admin Panel`) were too wide for a
320px topbar.

**Fix** (in `webapp/src/styles/teacher.css`):
- The switcher now stays on one row (`flex-wrap: nowrap`) with tighter gaps.
- Button padding, font size, and height step down at 640px and 480px.
- Below 480px the long label text is hidden, leaving short `Student →` and
  `Admin →` pills.
- The pills use the yellow-tinted theme treatment with a matching hover, so they
  look intentional instead of like default buttons.

**Verified:** At 320px the topbar is exactly 320px wide with no horizontal
overflow; logo, switcher, theme toggle, and avatar all fit on one line.

## 3. Spacing on the admin dashboard felt uneven

**Reported:** Spacing across the admin dashboard could be better, especially the
gap between the banner, filters, module nav, and content blocks.

**Cause:** Mixed margins, a negative top margin on the class filter, and fixed
desktop gaps that did not shrink on phones.

**Fix:**
- Removed the negative margin under the class filter.
- Added consistent vertical gaps for the admin shell at 640px and below, matching
  the teacher dashboard rhythm.
- Filter rows, toolbars, and banner link groups now stretch to full width and
  stack cleanly rather than hugging one side.
- Long admin page titles are left-aligned on mobile instead of centered.

## 4. Gray second-choice buttons did not match the theme

**Reported:** Gray buttons on the admin dashboard (for example `Bulk Import`,
`Refresh`, audit and table actions) did not match the rest of the app.

**Cause:** Admin pages used the `btn-secondary` class, but no stylesheet defined
it. The browser fell back to its default gray button face.

**Fix** (scoped to `.adm-shell` in `admin.css`):
- `btn-secondary` now uses a warm yellow/cream tint with a matching border.
- Hover fills with the theme accent and switches to the on-accent text colour.
- `:focus-visible` gets a clear accent ring for keyboard users.
- Table action buttons are kept on one line; the table wrapper scrolls
  sideways when needed.

## 5. Scrollbars were not on-brand

**Reported:** The scrollbars should be orange to match the theme.

**Cause:** No custom scrollbar rules existed, so the browser used its default
gray scrollbar.

**Fix** (in `webapp/src/styles/globals.css`):
- Applied a thin orange thumb with a soft track to `html` and to all scrollable
  elements.
- Added `::-webkit-scrollbar` rules for WebKit/Blink with the same colours.
- Hover turns the thumb to the yellow accent.

## 6. Class filter buttons were centered in a cluster

**Reported:** Instead of centering `All Classes`, `Class 10`, and `Class 12`,
they should stack one per row for a cleaner narrow-screen layout.

**Cause:** The class filters were flex rows that centered or wrapped the three
chips depending on available width, leaving an awkward cluster.

**Fix:**
- Added an `adm-class-chips` modifier to the class filter groups on the Users,
  Storage, and Doubts pages.
- At **540px and below**, these filters become a single column: each option is
  full width, left-aligned, and keeps a 42px touch height.
- The dashboard's own class scope uses the same one-per-row pattern, with the
  label on the left and the count badge on the right.

---

## Files touched

| File | Purpose |
| --- | --- |
| `webapp/src/styles/admin.css` | Admin-only responsive layout, themed secondary buttons, class chips, module nav |
| `webapp/src/styles/teacher.css` | Shared topbar switcher sizing, themed pill buttons, mobile containment |
| `webapp/src/styles/globals.css` | Global orange scrollbars, overflow clipping |
| `webapp/src/components/admin/AdminShell.tsx` | Left-aligned long admin titles |
| `webapp/src/app/admin/users/page.tsx` | Class filter modifier and mobile-friendly controls |
| `webapp/src/app/admin/storage/page.tsx` | Class filter modifier and mobile-friendly controls |
| `webapp/src/components/AdminDoubts.tsx` | Class filter modifier and mobile-friendly controls |
| `webapp/src/app/admin/curriculum/page.tsx` | Secondary button usage covered by the new theme styles |

## Verification checklist

- `npm run typecheck` passes.
- No horizontal overflow at 320px, 360px, or 390px on `/admin`,
  `/admin/users`, `/admin/curriculum`, `/admin/storage`, and `/admin/doubts`.
- The teacher and admin topbars stay on one row at 320px.
- Admin module buttons are 46px tall and one per row at 360px and below.
- Class filters are full-width rows at 540px and below.
- Secondary buttons use the warm theme tint, not the browser gray.
- Scrollbar thumb computes to the orange theme colour.
