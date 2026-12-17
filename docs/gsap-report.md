# GSAP report

GSAP **3.15.0** is already installed in `webapp/` (with `@gsap/react` 2.1.2). The `ScrollTrigger` plugin ships inside the same `gsap` package, so nothing new was downloaded for this work.

GSAP now runs in **20 places**. The speed lines behind the question ribbon (old #8) were removed on request. Every effect is skipped when the student asks for reduced motion, and the hover effects only run on devices that can hover, so phones are not affected.

Shared code: `src/lib/fx.ts` (helpers `onAppear` and `burst`), `src/components/FxLayer.tsx` (one file that owns most effects, mounted once in `app/layout.tsx`).

| # | Effect | Where | What the student sees |
|---|---|---|---|
| 1 | Study screen entrance | `components/useDashboardIntro.ts` | Sections fade up in turn, the practice cards pop in |
| 2 | Section headings | `FxLayer.tsx` (ScrollTrigger) | "Practice" and "Learn and ask" slide in as they scroll into view |
| 3 | Card tilt | `FxLayer.tsx` | The hovered card tilts toward the pointer in 3D |
| 4 | Button press | `FxLayer.tsx` | Buttons and chips squash a little when pressed |
| 5 | Number counter | `components/GsapNumber.tsx`, used in `StatOrb.tsx` | Streak and XP count up from zero |
| 6 | Streak flame | `FxLayer.tsx` | The flame flickers and sways |
| 7 | Mascot idle | `FxLayer.tsx` | The ribbon mascot floats and rocks |
| 8 | Removed | | The speed lines behind the question ribbon were taken out |
| 9 | Question popup | `FxLayer.tsx` | The popup springs open |
| 10 | Page change | `FxLayer.tsx` | The page fades and slides in when you move to another screen |
| 11 | Top bar shadow | `FxLayer.tsx` (ScrollTrigger) | The top bar gets a shadow once the page is scrolled |
| 12 | Theme wipe | `FxLayer.tsx` | Switching light or dark wipes the new colour across from the switch |
| 13 | Progress bars | `FxLayer.tsx` | Every bar fills from the left when it appears |
| 14 | Result banner | `components/MissionBanner.tsx` | "Well done" or "Keep practising" slams in, then the stars pop one by one |
| 15 | Confetti | `lib/fx.ts` (`burst`), used by the banner | A pass throws confetti |
| 16 | Chat bubbles | `FxLayer.tsx` | Each chat message pops in |
| 17 | Account menu | `FxLayer.tsx` | The menu opens with a small spring |
| 18 | Low-time timer | `FxLayer.tsx` | The timer pulses in the last minute of a test |
| 19 | Sign-in card | `FxLayer.tsx` | The card rises in |
| 20 | Error shake | `FxLayer.tsx` | A form error shakes once |
| 21 | Folder slider | `components/FolderRail.tsx`, `components/SheetShelf.tsx` | The entries fly out of the folder into the slider; the cheat sheet cards slide in |

The old CSS versions of #6, #7, #9 and #13 were switched off in `styles/effects.css` so GSAP is the only thing moving them.

## What was checked

- Type-check passes.
- In the browser, on the dev server: the Study screen, Ask AI, the paper folders and a result page were opened. The mascot, speed lines, flame, top bar shadow and the mission banner were confirmed to be driven by GSAP (their values change).
- **Not checked:** the preview pane was hidden, so the browser slowed the animations down and I could not watch them at full speed or judge their feel. Not opened: the exam screen (#18 timer pulse), the account menu (#17), the theme wipe (#12) and the sign-in error shake (#20). No production build was run.

## Wanted by the student, not by GSAP

Prompt Bar (Ask AI) is a ReactBits component. It uses small local icons (`components/reactbits/PromptBar/icons.tsx`) so it needs no extra install. The folder slider and the cheat sheet shelf are plain CSS and GSAP.
