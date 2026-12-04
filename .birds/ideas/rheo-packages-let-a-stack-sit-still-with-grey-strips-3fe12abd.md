---
id: rheo-packages-let-a-stack-sit-still-with-grey-strips-3fe12abd
short-id: '3'
title: Let a stack sit still, with grey strips
created-at: 2026-12-04T15:40:45+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T15:43:24+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/still.typ, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

Three changes to `@rheo/contents-panel` 0.2.0, asked for by the operator while reviewing bower's one-page book, where every hat but the current one is a strip (`compress: 0`):

1. **Read strips are grey.** A strip for a panel already passed looks exactly like a strip for a panel still to come. Only the current panel stands out.
2. **Strip titles drop down.** On hover, a strip's title always hangs DOWN from the strip, whichever side of the current panel it is on. Today it pops UP for strips after the current panel.
3. **A stack that does not scroll.** A new `stack(.., scroll: true)` option. With `scroll: false` the stack is not a scroll container: a wheel or touch over it scrolls the page, and the stack never scrolls on its own. The operator: "there is now nothing to scroll on the contents-panel; it should always be adjusted to the page height, with no scrollability".

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then `contents-panel/0.2.0/readme.md` sections `## Stacks` and `## A book: states, folding and following`.

## Facts

- **Strips** are styled in the section headed `---- Strips ----` of `src/contents.css` (anchor: `rg -n 'Strips ----' contents-panel/0.2.0/src`, one hit). Read strips get the accent fill at `.rheo-stack-scroll > .rheo-panel-strip[data-state="read"] {` and an accent hover label at `.rheo-panel-strip[data-state="read"]::after {` (one hit each). The hover label `.rheo-panel-strip::after` is placed `top: 0` for `.rheo-panel-before` strips and `bottom: 0` at `.rheo-panel-strip.rheo-panel-after::after {` (one hit). The comment above explains the bottom anchoring: the scroller (`overflow-y: auto`) would clip a label dropping from a strip pinned at its bottom edge.
- **The scroller** `.rheo-stack-scroll` has `overflow-y: auto`, a `max-height` from the viewport, and `overscroll-behavior: contain` (anchor, one hit), which stops a wheel at its end from reaching the page. Hats are `position: sticky` inside it.
- **The script** (`src/contents.js`): `const follow = aside.dataset.follow !== "false";` (one hit) reads the stack's follow flag; the listeners at `for (const type of ["wheel", "touchstart", "touchmove", "pointerdown"])` (one hit) pause following; `function tick()` (one hit) compensates and follows by writing `scroller.scrollTop`. Live switching, states and row folding run in `update`, separately.
- **Typst:** `#let stack(` in `src/lib.typ` has `follow: true` and writes `data-follow="false"` at `if not follow { attrs.insert("data-follow", "false") }` (one hit). `contents` builds its stack at `let stack-of(own) = stack(` (one hit) and passes `follow`, `compress`, `live` through.

## Steps

1. **Grey read strips.** Delete the two read-strip accent rules, so read and unread strips share the grey fill and plain label. Full-size read hats keep their accent fill. Update the Strips comment.
2. **Drop-down titles.** Anchor every strip's hover label `top: 0`, so it covers the strip and hangs below it. Remove the `rheo-panel-after` bottom rule. For `scroll: true` stacks, keep a label dropping from a strip at the scroller's bottom edge visible: try `padding-bottom` on the scroller equal to `var(--rheo-panel-hat-height) - var(--rheo-panel-strip-height)`, and measure in headless Chromium whether bottom-pinned sticky strips still pin at the same offsets (block 14's hat-offset assertions must still pass). If the padding breaks pinning, say so in the report and leave the bottom strips' labels clipped rather than popping them up. Rewrite the comment with what you measured.
3. **`scroll: false`.** Add `scroll: true` to `stack` (documented like `follow`) and pass it through `contents`. `scroll: false` writes `data-scroll="false"` on `.rheo-stack`.
   - CSS, under `.rheo-stack[data-scroll="false"]`: the scroller gets `overflow: visible; max-height: none; overscroll-behavior: auto;` and hats are not sticky (`position: relative; top: auto; bottom: auto`), since there is no scroll container to stick in.
   - JS: for such a stack, skip the follow step, the pause listeners and the `scrollTop` compensation; states, live switching, row folding and progress still run. A `scroll: false` stack behaves as `follow: false` whatever `follow` says.
   - The stack itself stays placed (fixed or seated) as before.
4. **Demo.** Add `demo/rheo/content/still.typ`: a copy of `one-book.typ`'s three-chapter one-page book with `live: true, compress: 0, scroll: false`. Add it to the static page loop (anchor `rg -n 'for f in index.html sections.html' contents-panel/0.2.0/demo/rheo/check.sh`).
5. **check.sh.** Static: `still.html` has `data-scroll="false"`; no other demo page has it. Runtime, reusing the live block's harness (anchor `rg -n '^# 15' contents-panel/0.2.0/demo/rheo/check.sh`) on `still.html`: after scrolling into chapter Two, Two is current and open, every other hat is a strip (read and unread strips have equal computed `background-color`), the scroller's `scrollTop` is 0 and its computed `overflow-y` is `visible`. Adjust existing assertions only where they encoded the accent read strip or the bottom-anchored label, and say which.
6. **readme.** Document `scroll:`, the grey read strips and the drop-down titles. Append a `## Migrating from 0.1.1` row only if a 0.2.0-only behaviour a site could rely on changed (read strips are no longer accent-coloured).

## Non-goals

- No change to full-size hats, open bodies, rows, or live switching.
- Do not cap or scroll the open panel's body when it is taller than the viewport.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0, ends with `demo/rheo OK`, and runs the new `still.html` checks.
2. `rg -n 'data-scroll' contents-panel/0.2.0/src/lib.typ contents-panel/0.2.0/src/contents.css contents-panel/0.2.0/src/contents.js` finds the option in all three.
3. The landing report states whether the bottom-padding fix kept sticky strips pinned (step 2).