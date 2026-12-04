---
id: rheo-packages-seat-the-contents-panel-beside-its-1543ba39
short-id: '1'
title: Seat the contents panel beside its column
created-at: 2026-12-04T12:16:33+01:00
priority: 3
labels:
- feat-contents-panel-placement
deps: []
closed: true
closed-at: 2026-12-04T12:21:21+01:00
---
Touches: contents-panel/0.1.1/demo/rheo/rheo.toml, contents-panel/0.1.1/src/contents.css, contents-panel/0.1.1/src/contents.js, contents-panel/0.1.1/src/lib.typ, contents-panel/0.1.1/readme.md, contents-panel/0.1.1/demo/rheo/check.sh, contents-panel/0.1.1/demo/rheo/content/numbers.typ

## Goal

`@rheo/contents-panel` 0.1.1 is modelled on the contents box at https://anil.recoil.org (its `toc.js` and `tw.css`, e.g. on https://anil.recoil.org/notes/ai-prepping), and its rows already copy that design's grid. What it does not yet copy is the box's place on the page, how much of the screen it takes, and how the title lines up with the rows. Make the package's DEFAULTS match the reference in those three respects. Every path below is relative to `/home/lox/code/_fcl/rheo-packages`.

How the reference behaves at ≥1024px: the article column (max 42rem) and an 18rem sidebar form one group of at most 72rem, centred in the viewport, with 2.5rem between them. The contents box sits in the sidebar, `position: sticky`, so its top starts level with the article title and pins under the site header as the page scrolls. Its list is capped at `max-height: 40vh` and scrolls inside the box, keeping the active row centred. Each row is a grid of a right-aligned tabular number and an ellipsised label, and the box's title starts on the same left edge as the rows' numbers.

How this package behaves today:
- **Placement.** The box is `position: fixed` against the viewport's right edge (`right: var(--rheo-panel-right)`; anchor `rg -n 'right: var\(--rheo-panel-right\);' contents-panel/0.1.1/src`, one hit, in the `.rheo-panel-aside {` rule, ~line 156). A page with a centred column therefore gets a wide dead gutter between its text and the box, and the two do not read as one group.
- **Width.** It is 16rem wide (`--rheo-panel-width: 16rem;`, ~line 54 of `contents.css`).
- **Height.** The list may grow to nearly the full viewport (`--rheo-contents-max-height: calc(100vh - var(--rheo-panel-top) - 6rem);`, ~line 107).
- **Numbers.** A caller cannot supply its own numbers. `numbered: true` draws the package's own `1`/`1.1` counting (`_numbers`, `rg -n '^#let _numbers' contents-panel/0.1.1/src`), and `numbered: false` leaves the number column empty. bower (a book generator whose skin uses this package) passes `numbered: false` and bakes `§2.1` into each title, so its numbers sit inside the labels and the rows do not line up.

Why it is `fixed` and must stay so: read the long comments in `lib.typ` and `contents.css`, and the readme's "The document is not wrapped in anything". Wrapping the page in a flex container breaks every template that sets a document title. That constraint stands. Do not reintroduce a wrapper or a sticky column.

## Steps

1. **Place the box beside the reserved column.**
   - The `reserve:` option (default `"body"`) already pads the chosen element on the panel's side by `calc(var(--rheo-panel-width) + 2 * var(--rheo-panel-gap))` (see `lib.typ`, anchor `rg -n '"padding-left" \} else \{ "padding-right" \}' contents-panel/0.1.1/src`). So the panel's room is that padding, and the box belongs in it.
   - In `contents.js`, when a `reserve` selector is in effect, measure the reserved element's content-box edge on the panel's side. Set the box so its near edge sits `--rheo-panel-gap` beyond that edge: for `side: right`, `left = contentRight + gap`; for `side: left`, mirror it. Do this through a custom property on the aside (e.g. `--rheo-panel-x`), with a CSS rule that uses it when the script has set it.
   - Recompute on `resize` and after `document.fonts.ready`. The script already re-measures on resize for the vertical offset (anchor `rg -n 'rheo-panel-top-gap' contents-panel/0.1.1/src/contents.js`), so put the horizontal measurement beside it.
   - Clamp so the box never runs past the viewport edge, i.e. never further right than `100vw - --rheo-panel-right - width`.
   - Keep the existing viewport-edge rule as the fallback: before the script runs, and when `reserve: none`.
   - The reserve element's own `max-width` and `margin: auto` then centre text and panel together, which is the reference's group, without the package knowing the column's width.
2. **Defaults.** In `contents.css` `:root`:
   - `--rheo-panel-width: 18rem` (was 16rem);
   - `--rheo-contents-max-height: 40vh`;
   - keep `--rheo-panel-gap: 2.5rem`.

   Update the matching `16rem` fallback literals in `lib.typ`'s reserve rule (`var(--rheo-panel-width, 16rem)`), and anywhere else `rg -n '16rem' contents-panel/0.1.1/src` finds the width's fallback.
3. **Fade under the pinned box.** Copy the reference's touch: once the box has pinned (its top is at the pinned offset, not still travelling with the page), add a class such as `stuck` to the aside. Draw a `3rem` gradient below the box from the page background to transparent, opacity 0 → 1 with a 0.2s transition, and `pointer-events: none`. The page background is `--rheo-panel-page-bg`. Compute `stuck` in the existing scroll handler. Do not add a second listener.
4. **Caller-supplied numbers.** Add a `number-of: auto` parameter to `contents(` (anchor `rg -n '^#let contents\(' contents-panel/0.1.1/src`, one hit), documented beside `title-of`/`depth-of` in the parameter comments above it.
   - When it is a function, call it on each entry element (the same element `title-of` receives) and render its result, a string or content, in the row's existing number span (`rheo-contents-num`), whatever `numbered:` is.
   - `auto` keeps today's behaviour exactly.
   - Add a demo page `contents-panel/0.1.1/demo/rheo/content/numbers.typ` that passes `number-of:` returning a fixed string per heading (e.g. `"7.1"`). Add `numbers.html` to the static checks' file loop in `check.sh` (anchor `rg -n 'for f in index.html sections.html' contents-panel/0.1.1/demo/rheo/check.sh`), and assert that page's rows carry those strings in `rheo-contents-num`.
5. **Title aligned with the rows.** The hat (the title strip with its accent rule hanging over the box's left rule) stays. But the title TEXT's left edge must line up with the left edge of the top-level rows' number column, within 2px, as in the reference. Adjust padding or margins on `.rheo-panel-title` or the list, not the hat's rule. Check it with `side: left` too (`demo/rheo/content/side.typ`).
6. **Readme.** Update the placement paragraph that says the box is anchored to the viewport's edge, and document `number-of:` and the new defaults. Keep the readme's existing tone.
7. **Geometry check.** Extend `demo/rheo/check.sh` with a headless-Chromium assertion on `nested.html` at `--window-size=1440,900`, following the pattern of the existing runtime check on `hidden.html` (anchor `rg -n 'RUNTIME VISIBILITY' contents-panel/0.1.1/demo/rheo/check.sh`). Have the page's own script settle, then read `getBoundingClientRect()` and assert:
   - the aside is 288px wide (±1);
   - the gap between the reserved element's content-box right edge and the aside's left edge is 40px (±2);
   - the space left of the reserved element's content box and the space right of the aside differ by at most 4px, i.e. the group is centred;
   - `.rheo-contents-list`'s computed `max-height` is at most 360px (40% of 900);
   - the title text's left edge and the first top-level row's `.rheo-contents-num` left edge differ by at most 2px.

## Non-goals

- Do not copy the reference's look: no bordered card, header strip, `>_` prompt, or its colours. The panel keeps its own frame, hat, rule and the rookery-mode colour mapping (`.rheo-panel-rookery`).
- Do not wrap the page or make the box `sticky` (see the readme's reason).
- Do not change the progress geometry, the row grid, the subsection thread, or the active-row centring in `contents.js`. These already follow the reference.
- Do not touch `contents-panel/0.1.0`.
- Do not change the breakpoint default (`64rem` ≈ the reference's 1024px).

## Uncertainty

`[data-rookery="window"]` and `data-rheo-panel-wrapped` already drop the aside back into the flow (`position: static`). The horizontal anchoring must leave those cases alone; skip it when the aside is not `position: fixed`. I have not checked how waterline (a site using this package with its own `body .rheo-panel-aside` overrides) is affected. A project rule that sets `right`/`left` itself should still win. If the CSS-variable approach would override such a rule, say so in your report rather than working around it.

## Verify

0. **First, make the demo build this checkout.** `contents-panel/0.1.1/demo/rheo/rheo.toml` declares no package source, so `@rheo/contents-panel:0.1.1` resolves through `~/.cache/typst/packages/rheo/contents-panel/0.1.1`. That is a downloaded copy, not a link into this repo, so the demo never sees edits made here.
   - Add `[packages.rheo]` with `path = "../../../.."` to the demo's `rheo.toml`. This is the repo root, which holds `contents-panel/0.1.1/`, the same `<root>/<name>/<version>` layout rookery's demos resolve `@rookery` through. Inside a flight the path resolves to the flight.
   - Confirm it took: after `just check`'s build, `rg -c 'rheo-panel-x|stuck' contents-panel/0.1.1/demo/rheo/build/html` must find the new CSS or JS in the built output.
   - If rheo refuses to override the `@rheo` namespace this way, stop and report. Do not touch `~/.cache/typst/packages`: it is machine-global state shared with every other checkout.
1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.1.1 && just check` exits 0. This builds `dist/`, compiles `demo/rheo` and runs `check.sh`, including the new geometry and `numbers.html` assertions.

## Follow-up for the human, after landing

Projects that import `@rheo/contents-panel:0.1.1` without a `[packages.rheo]` source, bower's books included, resolve it from `~/.cache/typst/packages/rheo/contents-panel/0.1.1`. That is currently a downloaded copy, so they see none of this until that copy is replaced, for instance by a symlink into this repo as the repo's `CLAUDE.md` describes for 0.1.0, or by a release.

bower's skin (`/home/lox/code/_fcl/bower/packages/docsite/0.1.0/src/lib.typ`, the `contents(` call) then passes `number-of:` with each twig's display number, stops baking `§n` into the row titles, and limits `levels:` to two depths.