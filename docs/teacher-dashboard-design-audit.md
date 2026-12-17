# Teacher Dashboard: Design Audit Report

Method: Impeccable `audit` playbook. Code-level review of `webapp/src/styles/teacher.css` (1481 lines), `webapp/src/styles/tokens.css`, `components/teacher/TeacherShell.tsx`, `components/teacher/teacher.tsx` and `app/teacher/page.tsx`. WCAG contrast ratios were computed from the token values. The Impeccable detector returned 0 findings on these files.

**Not done:** no live browser pass, no screenshots, no touch-gesture testing, no screen-reader run. Responsive and keyboard findings come from CSS and markup only. No PRODUCT.md or DESIGN.md exists, so the audit judged the code against itself.

## Audit Health Score

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 2 | Focus ring uses `--cream`, which is dark in light theme. Weak control borders. Clay text under 4.5:1 on the page. |
| 2 | Performance | 3 | One `transition: all`; no heavy blur or will-change found. |
| 3 | Theming | 2 | Tokens are used everywhere, but several are semantically wrong in light theme (`--cream`, `--navy-deep`, `--yellow` as text). |
| 4 | Responsive | 3 | Wrapping approach is solid; a few touch targets of 30 to 38px. |
| 5 | Implementation Integrity | 3 | Coherent token system; hard-coded fallbacks and a forced `!important`. |
| **Total** | | **13/20** | **Acceptable: significant work needed** |

## Implementation Integrity Verdict
**Pass, with caveats.** The dashboard is built on one token layer (`tokens.css`) and `teacher.css` almost never writes raw colours (11 hex/rgba hits, all fallbacks except one shadow). The weakness is that token names no longer match their meaning. `--yellow` is orange in dark and clay in light, `--cream` is a text colour in dark and a dark brown in light, `--navy-deep` is black in dark and dark coffee in light. Every component that borrows those names for the wrong job breaks in one theme.

## Executive Summary
- Score **13/20**, Acceptable.
- Issues: **P0: 0, P1: 4, P2: 5, P3: 3**.
- Top issues:
  1. Focus rings use `--cream`, which stays pale cream in light theme: 1.06:1 against the cards, so keyboard focus is invisible on chips and rows.
  2. Light-theme borders (`--line`, 14% coffee) measure 1.28:1; input and chip edges fail the 3:1 non-text rule.
  3. Clay text/links on the page background measure 4.33:1 and on the banner pill 3.69:1, below 4.5:1.
  4. Text inputs remove the outline and rely on a 28% tint ring that is about 1.3:1.
  5. Modal shadow is a hard-coded black `rgba(0,0,0,.6)`, too heavy on a light page.

## Detailed Findings

### P1 Major
**[P1] Clay text under 4.5:1 in light theme**
- Location: `.tch-switch-btn` (teacher.css:100), any `color: var(--yellow)` text
- Category: Accessibility / Theming
- Impact: Small bold link text is hard to read for low-vision users. Measured: clay `#ac4f26` on page `#ece6da` is 4.33:1; on the tinted banner pill 3.69:1.
- Standard: WCAG 1.4.3 (AA, 4.5:1)
- Recommendation: Deepen the light-theme accent to about `#a24a22` (5.1:1 on page) and add a separate `--accent-text` token.
- Command: `/impeccable colorize`

**[P1] Weak borders on controls**
- Location: `--line` in `tokens.css:83`; `.tch-chip`, `.tch-input`, `.tch-back`
- Category: Accessibility
- Impact: Border at 14% coffee is 1.28:1 against the card. Field and chip boundaries nearly vanish in bright rooms and projectors.
- Standard: WCAG 1.4.11 (3:1 for UI component boundaries)
- Recommendation: Add a `--control-border` token at about 3.2:1 for inputs and unselected chips; keep the faint `--line` only for card hairlines.
- Command: `/impeccable colorize`

**[P1] Focus ring invisible in light theme (misnamed token)**
- Location: teacher.css:325, 991 (`outline: 3px solid var(--cream)`); tokens.css:58, 93
- Category: Accessibility / Theming
- Impact: **Verified bug.** In light theme `--cream` is never remapped (only inside `.ribbon`, globals.css:778), so it stays `#f6e7d6`. That is 1.06:1 against the card and 1.02:1 against the page, so chip and row focus rings are effectively invisible for keyboard users. The same unremapped `--cream` also drives input borders and focus in `globals.css` (lines 547 to 552).
- Standard: WCAG 2.4.7, 2.4.11
- Recommendation: Introduce `--focus-ring` (single token, 3:1 against both page and surface) and use it everywhere.
- Command: `/impeccable polish`

**[P1] Text input focus relies on a faint ring**
- Location: teacher.css:1170
- Category: Accessibility
- Impact: `outline: none` plus a 28% tint ring. Border turns accent, which helps, but the ring itself is about 1.3:1.
- Standard: WCAG 1.4.11, 2.4.7
- Recommendation: Keep the accent border and add a 2px solid `--focus-ring` outline.
- Command: `/impeccable harden`

### P2 Minor
**[P2] Touch targets under 44px**: `.tch-chip` shrinks to 36 to 38px (lines 341, 356), `.tch-back` 38px, buttons at 30 to 32px (1416, 1435), 34px control at line 504. Guideline 44px (iOS) / 48dp. Teachers use tablets. Command: `/impeccable adapt`.

**[P2] Hard-coded modal shadow**: `rgba(0,0,0,0.6)` at line 1345. On a light page it reads as a dirty smudge. Use a tinted token shadow, for example `color-mix(in srgb, var(--ink) 22%, transparent)`. Command: `/impeccable polish`.

**[P2] `transition: all`** on `.tch-banner-note` (line 79). Animates layout properties on resize. List `background, border-color, box-shadow`. Command: `/impeccable optimize`.

**[P2] Forced `!important` on mobile chip height** (line 1479): signals a specificity conflict with the student stylesheet imported at the top (`@import "./student-dashboard.css"`). Command: `/impeccable layout`.

**[P2] Hard-coded fallbacks**: `var(--on-emerald, #000)` appears 6 times, `var(--caramel, #c98e63)` twice. In light theme the fallback `#000` would be wrong if the token were ever missing. Remove fallbacks or fix the token. Command: `/impeccable extract`.

### P3 Polish
- **[P3] Token names lie**: `--yellow` is orange/clay, `--cream` is dark in light mode, `--emerald` is orange. Rename to role tokens (`--accent`, `--text`, `--success`). Command: `/impeccable extract`.
- **[P3] Caramel at 2.43:1** is used for a decorative border/fill at lines 1078 to 1079. Fine for decoration, not for text. Do not use it for text.
- **[P3] Chip hover `translateY(-2px)`** with `transform` shifts the hit area under the pointer; fine, but check reduced-motion. No `prefers-reduced-motion` rule was found in `teacher.css`. Command: `/impeccable animate`.

## Patterns and Systemic Issues
1. **Semantic token debt**: raw palette names (`--yellow`, `--cream`, `--navy-deep`) are used as roles, so each theme must remap them. This is the root cause of three of the four P1 findings.
2. **Contrast was tuned for dark first**: dark passes (orange on near-black 5.34:1, muted text 7.17:1). Light was derived and left a few values just under the line.
3. **Single status palette missing**: success, warning, danger and info exist only as `--yellow`, `--orange`, `--sage`, so status cannot be distinguished without colour alone (no icon or label standard).

## Positive Findings
- Light theme exists and is selectable via `data-theme="light"` (tokens.css:63).
- Body text is excellent: ink on surface 11.2:1, muted ink 7.0:1.
- Pressed chips use `aria-pressed`, groups have `role="group"` and `aria-label`, decorative dots are `aria-hidden`.
- Responsive strategy (wrap, never truncate) is consistent and well documented in the CSS.
- Detector found no AI-slop patterns; `font-variant-numeric: tabular-nums` on counts is a nice touch.

## Recommended Actions
1. **[P1] `/impeccable colorize`**: apply the new light palette (see `teacher-light-palette.md`): deeper clay, a 3:1 control border, status colours.
2. **[P1] `/impeccable polish`**: replace `--cream` outlines with a `--focus-ring` token; fix modal shadow.
3. **[P1] `/impeccable harden`**: add a visible focus outline to text inputs.
4. **[P2] `/impeccable adapt`**: raise chips and buttons to 44px on touch devices.
5. **[P2] `/impeccable extract`**: add role tokens and drop hard-coded fallbacks.
6. **[P2] `/impeccable optimize`**: replace `transition: all`.
7. **[P3] `/impeccable animate`**: add `prefers-reduced-motion`.
8. **Final: `/impeccable polish`**

Re-run the audit after fixes to see the score improve.
