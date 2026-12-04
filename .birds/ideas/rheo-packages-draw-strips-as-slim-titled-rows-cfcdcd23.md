---
id: rheo-packages-draw-strips-as-slim-titled-rows-cfcdcd23
short-id: cf
title: Draw strips as slim titled rows
created-at: 2026-12-04T16:20:44+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T16:22:12+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/still.typ, contents-panel/0.2.0/demo/rheo/check.sh, contents-panel/0.2.0/demo/rheo/stack-test.js

## Goal

Add a second look for compressed hats ("strips") in `@rheo/contents-panel` 0.2.0: `stack(.., strips: "bar")` keeps today's 6px grey bar; `strips: "row"` draws each strip as a SLIM ROW on the page background, slightly taller than the bar, with the panel's title VISIBLE and clickable (its `href` link), and on hover only a background fill — no drop-down label, no change of height. Asked for by the operator reviewing bower's one-page book: "the slim folded-away slots should be white background, with the top-level title visible (and thus clickable) and slightly taller. No expand on hover, only hover fill-in."

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then `contents-panel/0.2.0/readme.md` sections `## Stacks` and `## A book: states, folding and following`.

## Facts

- **Strip markup:** a strip is a hat (`.rheo-panel-header`) with the extra class `rheo-panel-strip`, decided at build time in `stack` and rewritten at runtime by the live script; its children (title span with the `href` link, top arrow) are still in the DOM. Every hat has `data-label` with its plain title.
- **Strip CSS** lives under the heading `---- Strips ----` in `src/contents.css` (anchor `rg -n 'Strips ----' contents-panel/0.2.0/src`, one hit): `.rheo-panel-strip > * {` hides the children; `.rheo-panel-strip::after {` draws the hover label from `data-label`, shown by `.rheo-panel-strip:hover::after` (one hit each).
- **Height:** `--rheo-panel-strip-height: 6px;` (one hit) is the strip's exact border-box height; sticky offsets (`scroll: true` stacks) multiply it by strip counts, so a taller strip must change THIS variable, not a padding outside it.
- **Joined stacks:** under `.rheo-stack[data-joined="true"]` (block at the end of `contents.css`) strips get side rules, the accent edge and a hairline below. A row strip must sit correctly in a joined stack too.
- **Demo:** `demo/rheo/content/still.typ` is a three-chapter one-page book with `live: true, compress: 0, scroll: false, bar: [contents], bar-icon: ">_", joined: true`; runtime block 16 in `check.sh` (via `stack-test.js`) checks it after scrolling into chapter Two.

## Steps

1. **Option.** Add `strips: "bar"` to `stack`, passed through `contents`; assert it is `"bar"` or `"row"`; document it. `"row"` writes `data-strips="row"` on `.rheo-stack`.
2. **Row strips, CSS under `.rheo-stack[data-strips="row"]`:**
   - `--rheo-panel-strip-height` becomes a slim row: about `1.35rem` at the default font (title line plus a little padding), still an exact border-box height.
   - Background `var(--rheo-panel-page-bg)` (white on a white page), for read and unread alike.
   - Show the title span (and only it; keep the top arrow hidden): one line, ellipsis, the panel title font at a slightly smaller size, the muted (unread) title colour, left-padded like a hat's title. Its link stays clickable and inherits the colour, no underline.
   - Hover: fill the row with a light accent wash (`color-mix(in srgb, var(--rheo-panel-accent) 10%, var(--rheo-panel-page-bg))`); no `::after` label, no height change. Disable the drop-down `::after` entirely for row strips.
   - Separation: a 1px `--rheo-panel-rule` hairline between rows; in a joined stack keep the side rules and accent edge.
3. **Bars unchanged.** `strips: "bar"` (the default) looks and behaves exactly as now.
4. **Demo and checks.** Set `strips: "row"` in `still.typ`. In `check.sh`: static, `still.html` has `data-strips="row"`, no other page does. In runtime block 16 after scrolling into chapter Two (extend `stack-test.js`'s report as needed): every strip's computed `background-color` equals the page background; a strip's title element is visible (`offsetHeight > 0`) and contains an `<a href>`; every strip's height equals the computed `--rheo-panel-strip-height` within 1px; consecutive scroller children still touch. Keep all other assertions passing.
5. **Look at it.** Screenshot `still.html` unscrolled (headless Chromium served over `python3 -m http.server` started in the background, killed by PID) into `/tmp/claude-1000/-home-lox-code--fcl/36acfdcd-3241-4b58-b3b6-c873d32fb2f7/scratchpad/rows.png`.
6. **readme.** Document `strips:` with both looks.

## Non-goals

- No change to full-size hats, open bodies, live switching, `scroll:`, `joined:` or the bar.
- No markup change beyond `data-strips`; no JS change except the test helper.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0, ends with `demo/rheo OK`, and runs the new row-strip assertions.
2. `rg -n 'data-strips' contents-panel/0.2.0/src/lib.typ contents-panel/0.2.0/src/contents.css` finds both.
3. The landing report describes `rows.png`.