---
id: rheo-packages-join-a-stack-into-one-compact-box-8a083503
short-id: 8a
title: Join a stack into one compact box
created-at: 2026-12-04T15:48:48+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T15:50:34+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/still.typ, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

Add `stack(.., joined: false)` to `@rheo/contents-panel` 0.2.0. A joined stack draws as ONE compact box: the top bar (when present) is the box's header, and every panel inside it — strips, folded hats and the open panel — follows with NO gaps, separated only by hairlines, inside a single outer border. Asked for by the operator reviewing bower's one-page book: "there shouldn't be a big gap between the header and the contents; same with all collapsed panels — they should all be part of the same compact contents-panel."

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then `contents-panel/0.2.0/readme.md` sections `## Stacks` (including "A bar on top") and `## A book: states, folding and following`.

## Facts

- **Gaps.** `--rheo-stack-gap: 1.5rem;` (anchor, one hit in `src/contents.css`) separates panels (a rule with `margin-top: var(--rheo-stack-gap);`) and sits below the bar (`.rheo-stack-bar {` rule, `margin-bottom: var(--rheo-stack-gap);`). `--rheo-stack-bar-space` (anchor `--rheo-stack-bar-space: calc(`, one hit) adds bar height plus gap to the scroller's height budget.
- **Each panel is its own closed box** today: the hat draws top and sides with `border-radius: 3px 3px 0 0`, the body the sides and bottom, a folded or body-less hat closes itself with `border-radius: 3px`; borders are `1px solid var(--rheo-panel-rule)` with `border-left: 2px solid var(--rheo-panel-accent)` (mirrored for `side: left`). Strips are 6px bars with no border and a page-coloured hairline below.
- **The bar** is `<div class="rheo-stack-bar">` emitted inside `.rheo-stack` BEFORE `nav.rheo-stack-scroll`; the aside then has `data-bar="true"`. It is its own rounded box with the same border scheme.
- **Sticky offsets** (for `scroll: true`) are sums of `--rheo-panel-hat-height` and `--rheo-panel-strip-height` per hat; any change to hat or strip height must stay inside those variables. `scroll: false` stacks (`data-scroll="false"`) are not scroll containers and their hats are not sticky.
- **Demo:** `demo/rheo/content/still.typ` is a three-chapter one-page book with `live: true, compress: 0, scroll: false, bar: [contents], bar-icon: ">_"`, checked in `demo/rheo/check.sh` (blocks 6l, 6m and runtime 16).

## Steps

1. **Option.** Add `joined: false` to `stack` and pass it through `contents`; document it. `joined: true` writes `data-joined="true"` on `.rheo-stack`.
2. **One box, in CSS under `.rheo-stack[data-joined="true"]`:**
   - No gaps: the panel-to-panel margin and the bar's bottom margin are 0, and `--rheo-stack-bar-space` counts the bar's height only.
   - The bar keeps its top corners rounded (`3px 3px 0 0`) and a hairline bottom rule.
   - Every hat and body loses its own outer box: no top/bottom rounding except the very first element's top corners (when there is no bar) and the very last element's bottom corners; each keeps the 1px side rule and the accent edge, so the whole stack reads as one bordered column with one continuous accent edge; adjacent elements are separated by a single 1px `--rheo-panel-rule` hairline (no doubled borders).
   - Strips in a joined stack keep their 6px height, fill and hover drop-down, sit inside the side rules, and are separated by the hairline.
   - The last element (open body, folded hat or strip) closes the box with a bottom border and `0 0 3px 3px` corners.
   - Keep hat heights exact (`--rheo-panel-hat-height`, `--rheo-panel-strip-height`) so a joined `scroll: true` stack still pins correctly.
3. **Demo and checks.** Set `joined: true` in `still.typ`. In `check.sh`: static, `still.html` has `data-joined="true"` and no other page does. In runtime block 16 (on `still.html`), after scrolling into chapter Two, assert the bar's bottom edge equals the first strip's top edge within 1px, and every consecutive pair of children of `.rheo-stack-scroll` touches (next top − previous bottom ≤ 1px). Keep all other assertions passing.
4. **Look at it.** Capture `still.html` unscrolled (headless Chromium, `--screenshot`, served over `python3 -m http.server` started in the background and killed by PID): one box, bar on top, strips and the open panel inside, no gaps.
5. **readme.** Document `joined:` under `## Stacks` with a sentence on when to use it (a book whose other panels are all strips).

## Non-goals

- No change to unjoined stacks.
- No change to markup beyond the `data-joined` attribute, or to `contents.js`.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0, ends with `demo/rheo OK`, and runs the new joined assertions.
2. `rg -n 'data-joined' contents-panel/0.2.0/src/lib.typ contents-panel/0.2.0/src/contents.css` finds both.
3. The landing report describes the step-4 screenshot.