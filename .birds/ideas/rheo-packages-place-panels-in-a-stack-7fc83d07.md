---
id: rheo-packages-place-panels-in-a-stack-7fc83d07
short-id: '7'
title: Place panels in a stack
created-at: 2026-12-04T14:27:19+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-build-panels-from-supplied-entries-as-a-f3fa3096
closed: true
closed-at: 2026-12-04T14:53:12+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/panel.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/stack.typ, contents-panel/0.2.0/demo/rheo/content/frame-stack.typ, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

Add `stack(..)` to `@rheo/contents-panel` 0.2.0: ONE placed box that holds one or more panels and scrolls on its own. Placement moves from the panel to the stack. `contents` renders its panel inside a stack, with new `before:`/`after:` arguments for other panels to stack around it. A single panel becomes a stack of one.

## Background (shared by the contents-panel 0.2.0 birds)

All paths are relative to the repo root `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` first.

`@rheo/contents-panel` draws a contents box beside a web page (rheo's HTML output, written in Typst plus one JS module and one stylesheet). In 0.1.1 one call, `#show: contents.with(..)`, queries the page's own headings (or rookery `idea`s), emits an anchor before each, and draws ONE fixed `<aside class="rheo-panel-aside">` holding a flat list of `<a class="rheo-contents-link">` rows. The row for the section being read fills with scroll progress; passed rows stay marked.

0.2.0 is a version with breaking changes, built so that a site can show a VERTICAL STACK OF PANELS, one per page of a book, in one box beside the text: the current page's panel open and tracking reading, earlier pages marked read, later pages faint, all folded to their titles ("hats"). bower's HTML book (a separate repo) will replace its top chapter bar with such a stack, and the abstractions must stay generic enough for waterline's two sites, ohrg.org and weeknotes.ohrg.org. Those sites call `contents.with(reserve: none, breakpoint: none, offset-selector: ".site-header", align-selector: "[data-rookery='tab']", wrap: gutter.with(sticky: true))` (weeknotes adds `separator: idea`), and build a two-panel column of `frame(..)` prose panels on their index pages. They stay on 0.1.1 until they choose to migrate, so 0.2.0 may rename things, but every capability they use must still exist: `wrap:`, `separator: idea` and heading modes, `offset-selector`/`align-selector`, `breakpoint: none`, `reserve: none`, `frame` for a panel with no list, and the panel going static with its hat hidden inside `[data-rookery="window"]` and `.rookery-search-preview`.

The design was prototyped in `docs/spikes/contents-stack/` (`stack.html` plus `readme.md`, which records what was measured). Read the readme before any behaviour work; the facts that matter are restated in each bird.

The work is cut into five birds, in order: (1) cut the 0.2.0 directory; (2) panels from supplied entries, rendered as a tree; (3) a stack that places one or more panels; (4) panel states, folding and the stack's scroll; (5) contents-panel in CI. Each later bird assumes the earlier ones landed.

`just check` inside `contents-panel/0.2.0/` builds `dist/` (pnpm, vite), compiles `demo/rheo` with rheo, and runs `demo/rheo/check.sh`, which asserts on the built HTML and drives headless `chromium` (on PATH here) for runtime checks. The demo resolves the package from THIS checkout through `[packages.rheo] path = "../../../.."` in `demo/rheo/rheo.toml`, so it sees a flight's edits. Never touch `~/.cache/typst/packages`, which is machine-wide.

## Why the markup must be flat

The planned stack (next bird) pins every panel's hat to the top or bottom edge of the stack's scrolling box with `position: sticky`, so the hats of earlier pages pile at the top and those of later pages at the bottom. The spike (`docs/spikes/contents-stack/readme.md`) measured that this only works if EACH HAT IS A DIRECT CHILD OF THE SCROLLING ELEMENT. A panel that generates a box of its own clamps its hat inside that box, and the hats float mid-stack. So inside the scroller a stack is a flat run: hat, rows, hat, rows, and so on. A panel exists in the markup as a `data-panel` index shared by its two elements, not as a wrapper element. Panels with `display: contents` would also work, but the flat form avoids `display: contents`' accessibility quirks, so use the flat form.

## Steps

1. **Markup.** `stack(..panels, side: right, reserve: "body", breakpoint: "64rem", offset-selector: none, align-selector: none, wrap: none, aria-label: "Contents")` emits:
   - **The stack:** an `<aside class="rheo-stack">`, the positioned element.
   - **The scroller:** inside it, a `<nav class="rheo-stack-scroll">` with `aria-label`.
   - **The panels:** inside that, for each panel in order, its hat (`div.rheo-panel-header`, as in 0.1.1, with its `.rheo-panel-title`) and its body (`div.rheo-panel-body` holding the row tree, or the prose of a `frame`). Both carry `data-panel="<index>"`, and the body has `aria-labelledby` pointing at an id on its hat.
   - **Positional arguments:** these are what `panel(..)` (previous bird) and `frame(..)` return, now a pair `(hat, body)` for the stack to lay out rather than finished boxes. `none` values, such as a panel below its `min-entries`, are skipped. A stack with no panels emits nothing.
   - **Hat heights:** each hat has an exact `border-box` height, from a new `--rheo-panel-hat-height`, because the next bird sums hat heights to place them.
2. **Placement moves to the stack.** Move every placement behaviour from the 0.1.1 aside to `.rheo-stack`:
   - fixed against the viewport edge (anchor: `rg -n '^\.rheo-panel-aside \{' contents-panel/0.2.0/src`);
   - `side: left`;
   - seated beside the reserved column (`function seat()` in `contents.js`);
   - pinned under `offset-selector`, aligned with `align-selector`, and the fade under a pinned box;
   - the `reserve` padding and the `breakpoint` static mode, emitted by `let breakpoint-css = ` in `lib.typ`;
   - `wrap:`, which now wraps the whole stack and marks it `data-rheo-panel-wrapped`;
   - the static, hat-hidden mode inside `[data-rookery="window"]` and `.rookery-search-preview`.

   The scroller has `overflow-y: auto`, `overscroll-behavior: contain`, and a `max-height` of the viewport height minus `--rheo-panel-top` and a bottom margin. The per-list `--rheo-contents-max-height` cap goes; the stack's height is now the budget. Below the breakpoint, and when wrapped, the stack is static in the flow with no max-height.
3. **Page-wide state belongs to the stack.** `contents.js` writes `--rheo-panel-top` onto `document.body` (anchor: `rg -n 'document.body.style.setProperty' contents-panel/0.2.0/src`), so two placed boxes on one page would fight over it. Write it on the `.rheo-stack` element instead.
   - Run `setup` once per `.rheo-stack`, not per panel (`function setup(aside)` and `const start = () =>`), with one scroll and resize listener per stack.
   - Each panel's progress logic runs inside its stack's setup, over that panel's rows.
4. **`contents` renders a stack.** `contents(doc, before: (), after: (), ..)`:
   - It draws its own page's panel (from the query, or from `entries:`), and then `stack(..before, own, ..after, <its placement arguments>)`.
   - All of `contents`' placement arguments pass through unchanged, so a 0.1.1-style call still draws one placed panel.
   - The page-progress fill on the hat belongs to the page's own panel only.
5. **`frame` returns a panel.** `frame(cap-text:, top:, aria-label:, aside-class:, box-class:, body)` returns a panel (a hat if `cap-text` is given, plus a body) for a stack, and drops its placement parameters (`offset-selector`, `align-selector`, `reserve-selector`, `side`, `wrapped`), which now belong to `stack`. A stack of frames is what waterline's index column (two prose panels in a fixed wrapper, only the top one pinning) becomes: `stack(frame(..), frame(..), offset-selector: .., align-selector: ..)`.
6. **CSS.** The panel's look survives in the flat form:
   - Each panel body carries the left rule and the bottom rule its 0.1.1 box had.
   - Each hat keeps its accent rule and its overhang.
   - A gap of `--rheo-stack-gap` (default `1.5rem`) separates one panel's body from the next panel's hat.

   A one-panel stack must look as a 0.1.1 panel did. The existing geometry assertions in `check.sh` (width, gap from the text, title aligned with the number column) must keep passing, retargeted from `.rheo-panel-aside` to `.rheo-stack`.
7. **Demo.**
   - `demo/rheo/content/stack.typ` calls `contents` on its own headings with `before: (panel(title: [Earlier], href: <stack-earlier>, entries: (..three entries..)),)` and `after: (panel(title: [Later], min-entries: 0),)`, giving three panels, the last with a hat only. The `<stack-earlier>` label can target a heading on `entries-target.typ`.
   - `demo/rheo/content/frame-stack.typ` calls `#stack(frame(cap-text: "first")[Some prose.], frame(cap-text: "second")[More prose.], offset-selector: none)`.

   Add both pages to the static loop.
8. **check.sh.** Static assertions:
   - `stack.html` has exactly one `rheo-stack`;
   - three `rheo-panel-header` elements, and every hat and body is a direct child of `rheo-stack-scroll`;
   - the third panel has a hat and no rows;
   - `frame-stack.html` has one `rheo-stack` and two hats;
   - no page has `--rheo-panel-top` in an inline style on `<body>`.
9. **readme.** Document `stack`, `before:`/`after:`, the flat markup and why, `--rheo-stack-gap` and `--rheo-panel-hat-height`, and the new `frame`. Append to `## Migrating from 0.1.1`:
   - `.rheo-panel-aside` and `.rheo-panel-box` are replaced by `.rheo-stack` > `.rheo-stack-scroll` > hats and `.rheo-panel-body` siblings, so placement rules a site wrote for `.rheo-panel-aside` now target `.rheo-stack`.
   - `--rheo-panel-top` is set on `.rheo-stack`, not on `body`.
   - `frame`'s placement arguments moved to `stack`.
   - `--rheo-contents-max-height` is gone; the stack's scroller is the height budget.

## Non-goals

- No panel states (read/current/unread), no folding, no sticky hats, no follow, no compression. The next bird adds them, on top of this markup.
- Do not change the row tree or the entry shape from the previous bird.
- Do not touch `contents-panel/0.1.1/`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`, including the new `stack.html` and `frame-stack.html` assertions and the retargeted geometry block.
2. `just check-versions` at the repo root prints `check-versions OK`.