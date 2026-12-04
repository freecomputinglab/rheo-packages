---
id: rheo-packages-grey-inactive-rows-white-active-panel-0127b951
short-id: '012'
title: Grey inactive rows, white active panel
created-at: 2026-12-04T17:03:16+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T17:05:08+01:00
---
Touches: contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/check.sh, contents-panel/0.2.0/demo/rheo/stack-test.js

## Goal

In a stack with `strips: "row"`, swap the two backgrounds, as the operator asked on review: the INACTIVE panels (the slim row strips) are grey, and the ACTIVE panel's body is white (the page background). Today it is the other way round: row strips sit on the page background and an open panel's body has a faint grey wash.

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` and the comments in `contents-panel/0.2.0/src/contents.css` around the anchors below.

## Facts

- `--rheo-panel-surface: color-mix(in srgb, currentColor 3%, transparent);` (one hit in `src/contents.css`) is the open body's wash; `--rheo-panel-hat-surface: color-mix(in srgb, currentColor 5%, var(--rheo-panel-page-bg));` (one hit) is the grey of unread/folded hats. A rookery block re-points `--rheo-panel-surface` (anchor `--rheo-panel-surface: var(--idea-fold-color`).
- Row strips are styled in the section headed `---- Row strips (\`stack(strips: "row")\`)` (anchor `rg -n 'Row strips' contents-panel/0.2.0/src/contents.css`; the section heading is the first hit). There the strip background is `var(--rheo-panel-page-bg)` and hover fills a 10% accent wash.
- The current hat (filled with the accent) is unchanged by this bird.
- `demo/rheo/content/still.typ` uses `strips: "row"`; runtime block 16 in `demo/rheo/check.sh` (via `demo/rheo/stack-test.js`) asserts each strip's background EQUALS the page background. That assertion flips.

## Steps

1. Under `.rheo-stack[data-strips="row"]` only:
   - row strips get `background: var(--rheo-panel-hat-surface)` (grey), for read and unread alike;
   - hover fills with a slightly darker mix (e.g. `color-mix(in srgb, var(--rheo-panel-accent) 12%, var(--rheo-panel-hat-surface))`), still no height change and no drop-down;
   - open panel bodies (`.rheo-panel-body` not folded) get `background: var(--rheo-panel-page-bg)` (white), overriding `--rheo-panel-surface`.
   Update the section comment: the operator chose grey for inactive, white for active.
2. Stacks without `data-strips="row"` are unchanged.
3. In block 16 / `stack-test.js`: assert every row strip's computed background equals the computed `--rheo-panel-hat-surface` (resolve it with a probe, as the existing page-background probe does) and differs from the page background; assert the open body's computed background equals the page background. Keep every other assertion passing.
4. Screenshot `still.html` unscrolled (headless Chromium over `python3 -m http.server` started in the background, killed by PID) into `/tmp/claude-1000/-home-lox-code--fcl/36acfdcd-3241-4b58-b3b6-c873d32fb2f7/scratchpad/invert.png`.
5. In `readme.md`'s `strips:` section, say row strips are grey and the open panel white.

## Non-goals

- No change to bar strips, the bar, hats, joined borders, Typst or `contents.js`.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`.
2. The landing report describes `invert.png`.