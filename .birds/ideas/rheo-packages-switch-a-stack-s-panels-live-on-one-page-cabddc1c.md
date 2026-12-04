---
id: rheo-packages-switch-a-stack-s-panels-live-on-one-page-cabddc1c
short-id: ca
title: Switch a stack's panels live on one page
created-at: 2026-12-04T15:25:37+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T15:31:18+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/panel.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/one-book.typ, contents-panel/0.2.0/demo/rheo/check.sh, contents-panel/0.2.0/demo/rheo/stack-test.js

## Goal

Add a LIVE mode to `stack(..)` in `@rheo/contents-panel` 0.2.0, for a whole book printed on ONE page. In live mode the script, not the build, decides which panel is current: the panel whose part of the page holds the reading position. As the reader scrolls from one chapter into the next, that chapter's panel becomes current and opens, earlier panels turn read and fold, later ones stay unread and folded, and strips and sticky offsets follow.

The panels' look (box, spacing, hidden scrollbar, current-hat fill) is a separate bird that flies after this one; do not restyle here.

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then `contents-panel/0.2.0/readme.md` section `## A book: states, folding and following` (anchor: `rg -n '^## A book: states, folding and following' contents-panel/0.2.0/readme.md`, one hit). The consumer is bower's HTML book (a separate repo), which will print every chapter and its glossary on one page and call `stack(.., live: true)`.

## Facts (as the code stands now)

- **States are build-time only.** `stack` picks the current panel as the first with `state == "current"` (anchor: `rg -n 'let current = ps.position' contents-panel/0.2.0/src`, one hit) and from it computes each hat's `strip`, `side` (`"before"`/`"after"`) and the four offset counts (anchor `hats-before: count(places.slice(0, i), false)`). The hat function writes them as classes `rheo-panel-strip`, `rheo-panel-before`/`rheo-panel-after` and an inline style with `--rheo-panel-hats-before`, `--rheo-panel-strips-before`, `--rheo-panel-hats-after`, `--rheo-panel-strips-after` (anchor `"--rheo-panel-hats-before: "` in `src/panel.typ`, one hit). Counts exclude the hat itself. `data-state` goes on hat and body (anchor `attrs.insert("data-state", state)`, two hits in panel.typ). A folded panel is the class `rheo-panel-folded` on BOTH hat and body (anchor `let folded = if is-open`, one hit). `contents.js` touches none of these.
- **Script structure** (`src/contents.js`): `function setup(aside)` runs once per `.rheo-stack`. Rows are collected per panel body into `panels` (an array of per-panel section arrays) and flattened as `tracked` (anchor `const tracked = panels.flat()`, one hit); a row is kept only if its `<a href>` starts with `#` and the id exists. Same-page label targets DO render as `#…` fragments: in bower's built book a current panel's rows read `href="#loc-2"`.
- **The active-row bug for one page.** In `function update(now)`, each panel's sections are scanned with one reading position `pos` (anchor `const pos = atBottom ? docHeight - 1 : scrollY + 50;`, one hit). A panel's last top-level section ends at `docHeight`, and `deepest` is ONE variable shared across all panels (anchor `if (active) deepest = section;`, one hit), so with several panels on one page several rows are `active` at once and the LAST panel wins. Every mark in every panel gets `active`/`passed` toggled (anchor `section.link.classList.toggle("active", active)`).
- **Folding rows.** `folds` maps every `li` with children to `{base, manual, closeAt}`; `base` is read once from the build-time class. `want = manual ?? (base || path.has(li))`; `applyFold`/`expire` open the active path at once and close the old one 200ms later (anchor `const CLOSE_DELAY = 200;`). `path` comes from the single `deepest`.
- **The loop.** `function tick()` runs, per frame: `update` (if scrolled or dirty), `expire`, compensation via `anchorRow()` (the active row, or the topmost visible row while paused), then follow. Compensation re-measures only when the active row changes.
- **Page progress.** `--rheo-contents-page-progress` (anchor `aside.style.setProperty("--rheo-contents-page-progress"`) is scroll progress through the whole document, drawn only by the hat with class `rheo-contents-hat` (set by `panel(.., page: true)`).

## Steps

1. **`stack(.., live: false)`.** Add the parameter, documented like the others. When true, emit `data-live="true"` and `data-compress="<n>"` (when `compress` is set) on `.rheo-stack`. At build time, if no panel has `state: "current"`, a live stack treats the FIRST panel as current for its initial markup (the page loads at its top), so the HTML is correct before any script runs. `contents(.., live:)` passes it through.
2. **Each panel's region.** In live mode a panel owns the part of the page from its START to the next panel's start. Its start is the element its hat `href` points at when that href is a same-page `#id`, else its first tracked row's target. A panel with neither (no href, no rows) has no region and can never become current; it keeps its build-time state. Compute starts with the same `top()` measure rows use, refreshed on resize/dirty.
3. **Picking the current panel.** Each `update`, the current panel is the last panel with a region whose start is `<= pos`; if `pos` is above every start, the first panel with a region. When it changes, in one pass:
   - set `data-state` on every hat and body: `read` before it, `current` on it, `unread` after;
   - toggle `rheo-panel-folded` on hat and body: only the current panel is open (a panel the caller built with an explicit `open: true` stays open);
   - recompute each hat's `rheo-panel-strip` (more than `data-compress` panels from current), `rheo-panel-before`/`rheo-panel-after`, and the four offset custom properties, with the SAME rule as the Typst code (factor it into one JS function and say in a comment it mirrors `stack` in lib.typ);
   - move the class `rheo-contents-hat` (page progress) to the current hat only if the caller set `page: true` on some panel; otherwise draw no page progress in live mode.
4. **Rows in live mode.** Only the CURRENT panel's sections take part in active/progress/path; bound its last section's `end` at the next panel's start, not `docHeight`. Rows of read panels are drawn passed by the existing CSS, unread ones plain: clear `active` and `--rheo-contents-progress` on rows outside the current panel. The fold path is the current panel's; rows in other panels fall back to their `base`.
5. **Motion.** A panel switch is a large height change above the anchor row. Measure the new anchor row BEFORE writing the switch, as the row-change code already does, so compensation covers the first frame; keep the loop alive while the fold transitions run. Under `prefers-reduced-motion` the switch is instant.
6. **Non-live stacks are unchanged.** Every rule above runs only under `data-live="true"`.
7. **Demo.** Add `demo/rheo/content/one-book.typ`: three chapters on ONE page, each a level-1 heading with a label (`<c1>`, `<c2>`, `<c3>`) and at least four labelled subheadings at two depths with filler so the page is several screens tall. Draw `#stack(panel(title: [One], href: <c1>, entries: (..), fold: 2, page: true), panel(title: [Two], href: <c2>, ..), panel(title: [Three], href: <c3>, ..), compress: 1, live: true)` (add a fourth, hat-only `panel(title: [End], min-entries: 0)` if compress needs a far hat to strip), with a demo `<style>` capping the scroller height so it overflows, as `book-2.typ` does. Add it to `check.sh`'s static page loop (anchor `rg -n 'for f in index.html sections.html' contents-panel/0.2.0/demo/rheo/check.sh`).
8. **check.sh.** Static: `one-book.html` has `data-live="true"`, its first hat is `data-state="current"` and the others `unread`. Runtime, as a new block after `# 14. FOLD AND FOLLOW` (anchor, one hit) using `stack-test.js` (generalise its hard-coded `[data-state="current"]` lookup at anchor `const current = scroller.querySelector('.rheo-panel-body[data-state="current"]')` to re-query the current body on every snapshot): scroll to a subheading of chapter Two and assert hats read `read, current, unread`, only Two's body is open, exactly one `.active` row in the whole stack and it is inside Two; scroll back to the top and assert One is current again. Keep block 14 passing unchanged.
9. **readme.** Document `live:` in `## A book: states, folding and following` (how a panel's region is found, what changes on a switch). Fix the sentence "Only rows whose targets are on this" for live mode, and the "written at build time" wording for sticky hats/strips (still true for non-live stacks).

## Non-goals

- No change to non-live stacks' behaviour.
- No restyling (box, padding, colours, scrollbar): a later bird owns `contents.css`'s look.
- No URL hash updates or history writes on panel switch.
- Do not touch `contents-panel/0.1.1/`, `.github/`, or `~/.cache/typst/packages`.

## Uncertainty

Region starts assume panels appear on the page in stack order. If a start is below the next panel's start, treat that panel as having no region and say so in a script comment; do not sort.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0, ends with `demo/rheo OK`, and runs the new one-book runtime block as well as block 14.
2. `cd /home/lox/code/_fcl/rheo-packages && just check-versions` prints `check-versions OK`.