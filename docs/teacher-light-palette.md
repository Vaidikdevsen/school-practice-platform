# Teacher Dashboard: Light Theme Palette ("Chalk and Clay")

A refinement of the existing "Oat and Clay" light theme in `webapp/src/styles/tokens.css`. It keeps the warm, low-glare identity and the clay accent, and fixes the contrast gaps found in `teacher-dashboard-design-audit.md`. Every pair below was computed against WCAG 2.x. Nothing here has been applied to the code yet.

## Core palette

| Role | Token | Hex | Notes |
|---|---|---|---|
| Page background | `--bg` | `#f3ede2` | warm chalk |
| Card / panel | `--surface` | `#fbf8f2` | lifted off the page |
| Raised (modals, menus) | `--surface-raised` | `#ffffff` | only for floating layers |
| Tint fill | `--latte` | `#e7dece` | chips at rest, table stripes |
| Text | `--ink` | `#2e251f` | warm near-black |
| Secondary text | `--ink-soft` | `#473e38` | |
| Muted text | `--ink-muted` | `#67605a` | |
| Hairline border | `--line` | `#d6d2cc` | cards, dividers only |
| Control border | `--control-border` | `#908a84` | inputs, unselected chips |
| Accent (clay) | `--accent` | `#a24a22` | buttons, links, progress |
| Accent hover | `--accent-hover` | `#8c3d1a` | |
| Text on accent | `--on-accent` | `#fffaf2` | |
| Decorative caramel | `--caramel` | `#b87444` | fills and borders only, never text |
| Focus ring | `--focus-ring` | `#2e251f` | 2px outline, 2px offset |

## Status colours (add an icon or label with each, never colour alone)

| Meaning | Token | Hex | 12% tint background |
|---|---|---|---|
| Success / correct | `--success` | `#4f6b45` | `#e6e7dd` |
| Warning / needs attention | `--warning` | `#8a5a00` | `#ede5d5` |
| Danger / weak / wrong | `--danger` | `#a93a2a` | `#f1e1da` |
| Info | `--info` | `#3d5a73` | `#e4e5e3` |

## Verified contrast

| Pair | Ratio | Requirement | Result |
|---|---|---|---|
| Text on page | 12.87 | 4.5 | Pass |
| Text on card | 14.14 | 4.5 | Pass |
| Muted text on card / page | 5.83 / 5.30 | 4.5 | Pass |
| Clay text on card / page | 5.60 / 5.09 | 4.5 | Pass |
| Clay link on 10% clay tint | 4.87 | 4.5 | Pass |
| Text on clay button | 5.71 | 4.5 | Pass |
| Text on clay hover | 7.22 | 4.5 | Pass |
| Success / warning / danger / info text on card | 5.63 / 5.59 / 5.96 / 6.81 | 4.5 | Pass |
| Each status colour on its own tint | 4.73 to 5.71 | 4.5 | Pass |
| Text on white-on-status button (danger / success) | 6.08 / 5.74 | 4.5 | Pass |
| Control border on card | 3.22 | 3.0 | Pass |
| Caramel decorative on card | 3.53 | 3.0 | Pass |
| Hairline on card | 1.42 | none (decorative) | n/a |

Compared with the current light theme: clay text on the page rises from 4.33 to 5.09, control borders from 1.28 to 3.22, and the pill-banner link from 3.69 to 4.87.

## Ready-to-paste tokens

```css
:root[data-theme="light"] {
  color-scheme: light;

  --bg: #f3ede2;
  --surface: #fbf8f2;
  --surface-raised: #ffffff;
  --latte: #e7dece;
  --line: #d6d2cc;
  --control-border: #908a84;

  --ink: #2e251f;
  --ink-soft: #473e38;
  --ink-muted: #67605a;

  --accent: #a24a22;
  --accent-hover: #8c3d1a;
  --on-accent: #fffaf2;
  --caramel: #b87444;

  --success: #4f6b45;
  --warning: #8a5a00;
  --danger: #a93a2a;
  --info: #3d5a73;
  --success-tint: #e6e7dd;
  --warning-tint: #ede5d5;
  --danger-tint: #f1e1da;
  --info-tint: #e4e5e3;

  --focus-ring: #2e251f;
  --shadow-pop: 0 20px 50px -12px color-mix(in srgb, #2e251f 28%, transparent);

  /* map the legacy names so existing components pick this up unchanged */
  --yellow: var(--accent);
  --emerald: var(--accent);
  --on-emerald: var(--on-accent);
  --on-sand: var(--on-accent);
  --on-copper: var(--on-accent);
  --orange: var(--danger);
  --copper: var(--danger);
  --sage: var(--caramel);
  --paper: var(--surface);
  --paper-deep: var(--bg);
  --coffee: var(--ink);
  --coffee-deep: var(--ink);
  --cream: var(--ink);
  --blue-text: var(--ink);
  --glass: var(--surface);
  --veil: var(--bg);
  --focus: 0 0 0 2px var(--bg), 0 0 0 4px var(--focus-ring);
}
```

## Where each colour goes on the teacher dashboard

- **Page and cards:** `--bg` behind the shell; `--surface` for stat orbs, class summary cards and tool tiles.
- **Class chips:** rest = `--latte` fill with `--control-border` edge; pressed = `--accent` fill with `--on-accent` text.
- **Primary actions** (Upload, Post announcement): `--accent`, hover `--accent-hover`.
- **Class health / reports:** strong = `--success`, needs help = `--warning`, weak = `--danger`; always with an icon or label.
- **Doubts and requests badges:** `--info` on `--info-tint`.
- **Modal (upload / requests):** `--surface-raised` with `--shadow-pop`, replacing the black `rgba(0,0,0,.6)` shadow.

## Notes
- Pure white appears only in floating layers, so the page stays low-glare for long sessions.
- The dark theme is unchanged.
- To apply: paste the token block into `tokens.css`, replacing the existing `:root[data-theme="light"]` rule, then fix the P1/P2 items in the audit (focus ring token, input outline, 44px targets). Verify visually in a browser before shipping.
