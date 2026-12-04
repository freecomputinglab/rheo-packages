---
id: rheo-packages-fold-and-follow-the-panel-stack-04b6b747
short-id: '04'
title: Fold and follow the panel stack
created-at: 2026-12-04T14:27:19+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-place-panels-in-a-stack-7fc83d07
closed: true
closed-at: 2026-12-04T15:09:57+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/book-1.typ, contents-panel/0.2.0/demo/rheo/content/book-2.typ, contents-panel/0.2.0/demo/rheo/content/book-3.typ, contents-panel/0.2.0/demo/rheo/check.sh, contents-panel/0.2.0/demo/rheo/stack-test.js

## Goal

Make the stack from the previous bird read top to bottom as a book's contents:

- **Panel states:** each panel has a state (read, current, unread).
- **Folding:** every panel but the current one folds to its hat, and the current one folds its rows at a level, opening only the path to what is being read.
- **Pinned hats:** the hats of earlier panels pin to the top of the stack and those of later panels to the bottom.
- **Strips:** distant hats shrink to strips.
- **Following:** the stack's scroll follows the reader.

Every mechanism here was prototyped and measured in `docs/spikes/contents-stack/stack.html`; its `readme.md` records the numbers. Port the mechanisms, not the prototype's code style.

## Background (shared by the contents-panel 0.2.0 birds)

All paths are relative to the repo root `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` first.

`@rheo/contents-panel` draws a contents box beside a web page (rheo's HTML output, written in Typst plus one JS module and one stylesheet). In 0.1.1 one call, `#show: contents.with(..)`, queries the page's own headings (or rookery `idea`s), emits an anchor before each, and draws ONE fixed `<aside class="rheo-panel-aside">` holding a flat list of `<a class="rheo-contents-link">` rows. The row for the section being read fills with scroll progress; passed rows stay marked.

0.2.0 is a version with breaking changes, built so that a site can show a VERTICAL STACK OF PANELS, one per page of a book, in one box beside the text: the current page's panel open and tracking reading, earlier pages marked read, later pages faint, all folded to their titles ("hats"). bower's HTML book (a separate repo) will replace its top chapter bar with such a stack, and the abstractions must stay generic enough for waterline's two sites, ohrg.org and weeknotes.ohrg.org. Those sites call `contents.with(reserve: none, breakpoint: none, offset-selector: ".site-header", align-selector: "[data-rookery='tab']", wrap: gutter.with(sticky: true))` (weeknotes adds `separator: idea`), and build a two-panel column of `frame(..)` prose panels on their index pages. They stay on 0.1.1 until they choose to migrate, so 0.2.0 may rename things, but every capability they use must still exist: `wrap:`, `separator: idea` and heading modes, `offset-selector`/`align-selector`, `breakpoint: none`, `reserve: none`, `frame` for a panel with no list, and the panel going static with its hat hidden inside `[data-rookery="window"]` and `.rookery-search-preview`.

The design was prototyped in `docs/spikes/contents-stack/` (`stack.html` plus `readme.md`, which records what was measured). Read the readme before any behaviour work; the facts that matter are restated in each bird.

The work is cut into five birds, in order: (1) cut the 0.2.0 directory; (2) panels from supplied entries, rendered as a tree; (3) a stack that places one or more panels; (4) panel states, folding and the stack's scroll; (5) contents-panel in CI. Each later bird assumes the earlier ones landed.

`just check` inside `contents-panel/0.2.0/` builds `dist/` (pnpm, vite), compiles `demo/rheo` with rheo, and runs `demo/rheo/check.sh`, which asserts on the built HTML and drives headless `chromium` (on PATH here) for runtime checks. The demo resolves the package from THIS checkout through `[packages.rheo] path = "../../../.."` in `demo/rheo/rheo.toml`, so it sees a flight's edits. Never touch `~/.cache/typst/packages`, which is machine-wide.

## Behaviour to implement

1. **States.** `panel(.., state: none)` takes `"read" | "current" | "unread" | none`, set as `data-state` on the panel's hat and body.
   - **Read:** the hat is filled with the accent, and every row is drawn as `passed`.
   - **Current:** the hat has an accent outline. The page's own panel made by `contents` is `current` unless the caller says otherwise.
   - **Unread:** the hat is faint (`--rheo-panel-title-fg` at reduced opacity).
   - **Static only:** only the current panel's rows track scroll progress. The JS from the previous birds already skips other-page targets, so no extra work should be needed; confirm it.
2. **Open and folded.**
   - **Folding a panel:** `panel(.., open: auto)`. `auto` means open if `state` is `"current"` or `none`, and folded otherwise. A folded panel shows only its hat; its body collapses to zero height.
   - **Folding rows:** `panel(.., fold: none)` takes `none` or an int. In an open panel, an item at tree depth `fold` or deeper is closed, except:
     - an item on the ACTIVE PATH, the strict ancestors of the active row, is open. The active row's own children stay closed, by the operator's decision.
     - an item the reader opened by hand stays open, and one they closed by hand stays closed, until the page is left.
   - **Delayed closing:** a newly active path opens in the same frame. The previous path closes 200ms later, re-checked when the timer fires, so a reader on a section boundary does not make rows flap.
   - **First paint:** write the open and closed classes for the base fold level into the HTML at build time, so the page is correct before any script runs. Enable transitions only after the first frame, so nothing animates in on load.
   - **Disclosure:** give each item with children a `<button class="rheo-contents-toggle" aria-expanded=..>` for the manual toggle.
   - **Animation:** open and close animate height with `interpolate-size: allow-keywords`, with an `@supports not (interpolate-size: allow-keywords)` fallback using `display: grid` and `grid-template-rows: 0fr` → `1fr` on the child list's wrapper, plus `min-height: 0; overflow: hidden` inside.
   - **Tab order:** closed lists also get `visibility: hidden`, with a delayed transition, so their links leave the tab order.
   - **Padding:** padding lives inside the child list, not on its wrapper, or every closed list leaks it.
   - **Reduced motion:** all transitions are off under `prefers-reduced-motion`.
3. **Sticky hats at both ends.** Inside `.rheo-stack-scroll`, each hat is `position: sticky` with BOTH `top` and `bottom` set, so it sticks to whichever edge it would leave by.
   - **Offsets:** `top` is the summed height of the hats before it, and `bottom` the summed height of the hats after it. Both are pure functions of the hat's position and the hat heights, so write them at build time as inline custom properties (counts of full hats and of strips before and after), combined in CSS with `--rheo-panel-hat-height` and `--rheo-panel-strip-height`. No script is needed.
   - **Background:** hats have opaque backgrounds (`--rheo-panel-page-bg`).
4. **Compression.** `stack(.., compress: none)` takes `none` or an int `n`. With a current panel present, a hat more than `n` panels away from it becomes a strip: class `rheo-panel-strip`, `--rheo-panel-strip-height` default `6px`, title hidden.
   - **Hover:** on hover the title shows via `::after { content: attr(data-label) }`. It is absolutely positioned, anchored to the strip's top for earlier panels and its bottom for later ones, so it never clips at the stack's edge, and above its neighbours.
   - **Markup:** emit `data-label` on every hat.
5. **Follow, compensation, pause.** One `requestAnimationFrame` loop per stack, in this order each frame:
   - **Update the active row.** The reading position is `scrollY + 50` px, as in 0.1.1, with the same section-end rule.
   - **Expire pending closes.**
   - **Compensate.** Add `(the anchor row's offset in the scroller now − last frame) + (scrollTop now − last frame)` to `scrollTop`. The anchor row is the active row, or, while following is paused, the topmost visible row. Measure the new active row's offset BEFORE adding its class, so the first frame is covered. This must run every frame. Compensating only when the animation ends leaves the row drifting for 250ms; the spike measured a 143px jump without per-frame compensation and 14px with it.
   - **Follow.** Ease `scrollTop` toward putting the active row at the focal line, `stack(.., focal: 0.33)` × the scroller's height, by `0.14 ×` the remaining distance, snapping under 0.5px.
   - **Pause and resume:** `wheel`, `touchstart`, `touchmove` and `pointerdown` on the scroller pause following (pointerdown also catches scrollbar drags). The next change in `window.scrollY` resumes it, easing back.
   - **Idling:** the loop stops when nothing is moving and restarts on scroll, resize or a toggle.
   - **Turning it off:** `stack(.., follow: true)`; `false` turns following off and keeps compensation.
6. **Below the breakpoint and when wrapped.** The stack is static in the flow (previous bird). States, folding and compression still apply, so on a phone the whole stack sits above the article with only the current panel open. Sticky piling and follow are off there, since there is no scroller with a height budget.
7. **Demo.** Three pages `book-1.typ`, `book-2.typ` and `book-3.typ`. Each calls `contents` on its own headings, at least 12 headings at 3 depths with enough filler that the page is several screens tall, with `before:` and `after:` panels for the other two pages built from supplied entries (labels to their headings).
   - **States:** book-1 is the read panel on book-2, and so on.
   - **Arguments:** use `fold: 2`, `compress: 1` on book-2, and set the stack's `max-height` small enough (e.g. via an inline style or a demo stylesheet) that the stack overflows.
   - **Test helper:** add `demo/rheo/stack-test.js`, a script the checks inject. It shims `requestAnimationFrame` with `setTimeout(cb, 16)` and drives `window.scrollTo` in steps. Headless Chromium under `--virtual-time-budget` runs one animation frame and fires no `scroll` events, so the package's loop must poll `scrollY` each frame, which works in a real browser too. After each step it records the active row, the open items, the anchor row's offset and the hats' rects into `<pre id="REPORT">`, read back with `--dump-dom` and a budget of at least 60s.
8. **check.sh.** Static assertions on `book-2.html`:
   - the hats' `data-state` values are read, current, unread;
   - book-1's and book-3's bodies are folded;
   - in book-2, items at depth 2 and deeper are closed in the HTML.

   Runtime assertions on `book-2.html`, through `stack-test.js` and headless Chromium:
   - after scrolling to a depth-3 heading, exactly its ancestors are open;
   - the active row settles within 4px of the focal line;
   - the earlier hat's `top` and the later hat's `bottom` equal their computed offsets within 1px;
   - with `compress: 1`, a hat two panels away is no taller than `--rheo-panel-strip-height` plus 1px.
9. **readme.** Document `state`, `open`, `fold`, `compress`, `follow` and `focal`, the manual toggle, reduced motion, and the strip and hat height properties. Append rows to `## Migrating from 0.1.1` for anything renamed.

## Non-goals

- Do not open the active row's own children. Only its ancestors open.
- No keyboard handling inside the scroller beyond native focus and tab order.
- Do not persist manual toggles across pages (no storage).
- Do not touch `contents-panel/0.1.1/`.

## Uncertainty

`interpolate-size` is in Chromium 158 here, and the fallback was tested too, but Firefox and Safari support for it is unchecked. The fallback must therefore work on its own: test it once by forcing it, e.g. by temporarily inverting the `@supports` condition, and say so in the landing report. A screenshot of a scrolled page under headless `--screenshot` comes out blank; `docs/spikes/contents-stack/shot.mjs` captures one over the DevTools protocol, if you want to look rather than measure.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`, including the static and runtime `book-2.html` assertions above.
2. `just check-versions` at the repo root prints `check-versions OK`.