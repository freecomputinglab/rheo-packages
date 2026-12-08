---
id: rheo-packages-chapter-fold-arrows-3cf907e9
short-id: 3c
title: chapter fold arrows
created-at: 2026-12-08T16:35:31+01:00
priority: 3
labels:
- feat-chapter-fold
deps:
- blocked-by:rheo-packages-contents-panel-rehydrate-c31ad4b6
closed: true
closed-at: 2026-12-08T17:37:04+01:00
---
## Goal

Give every chapter (panel) hat in a contents-panel stack a fold arrow on the right, like the arrow section rows already have, so a reader can unfold any folded chapter to see its sections and fold it again. Today a folded panel shows only its title: in a stack its hat (`div.rheo-panel-header`), or the slim strip that hat becomes (`.rheo-panel-strip`), has no toggle. The only way to open it is a narrow-screen tap on the title, which opens one way only. Bower's HTML book (`/home/lox/code/_fcl/bower`, its docsite skin) is the client asking for this. Its chapter pages and its book page draw every non-current chapter as a folded strip (`strips: "row"`) whose section rows are already in the HTML, hidden by CSS.

Ship it as a **new version, contents-panel 0.2.3**. Released version directories are never edited. Version 0.2.2 is being made by the bird `rheo-packages-contents-panel-rehydrate-c31ad4b6` ("contents-panel rehydrate"). That bird gives `setup(aside)` one `AbortController` per aside, held in a module-level `WeakMap`, so `setup` can be re-run under rheo's morph, and every listener goes on that signal. This bird depends on it and builds on 0.2.2.

Touches: contents-panel/0.2.3/, .github/workflows/check.yml

## Where things are (anchors run at filing against 0.2.1; each had one hit. After the bump they live in 0.2.3 too)

Search from `contents-panel/0.2.3`. If an anchor is gone, widen to `contents-panel/`. If it is still gone, report the miss; do not recreate code.

- Hat markup: `rg -n -F 'html.elem("span", attrs: (class: "rheo-panel-title"), cap-text)' src`. This is in `src/panel.typ`, inside `panel()`'s hat closure, ~line 213. The hat's children are this title span and, only when `top: true`, `a.rheo-panel-top` (the `↑` back-to-top link). Hat attrs include `id`, `data-panel`, `data-state`, `data-label` and, when forced, `data-open`.
- Build-time folding: `rg -n -F 'let folded-in(place) = {' src` (`panel.typ` ~155) and `rg -n -F 'let forced(attrs, place) = {' src` (~162). A panel is folded at build time when `open: auto` and its state is neither none nor `"current"`. A bool `open:` writes `data-open`.
- Existing row arrow, the look to copy: `rg -n -F 'class: "rheo-contents-toggle",' src`, in `src/lib.typ` `_rows()` ~413. It is a `<button>` with `aria-expanded` and `aria-label`. Its glyph rule is `rg -n -F '.rheo-contents-toggle::before {' src`, in `src/contents.css` ~1067. It draws `▸`, rotated 90deg under `.rheo-contents-open > .rheo-contents-toggle::before` (~1077).
- Folded body is hidden by CSS only: `rg -n -F '.rheo-panel-body.rheo-panel-folded {' src` (`contents.css` ~626, `display:none`).
- Strip children are hidden: `rg -n -F '.rheo-panel-strip > * {' src` (~664). The row-mode strip shows only its title: `rg -n -F '.rheo-stack[data-strips="row"] .rheo-panel-strip > .rheo-panel-title {' src` (~740).
- `a.rheo-panel-top` sits at the hat's right end through `margin-left:auto` (`contents.css` ~787).
- JS panel collection: `rg -n -F 'const forced = (body || hat).dataset.open;' src`, in `src/contents.js` `setup()` ~362. Each panel record `p` has `p.forced` (true, false or null), `hat`, `body` and `link`. `allPanels` holds every panel. `stackPanels` is non-empty only for a live stack (`data-live="true"`, ~373).
- Live switching: `rg -n -F 'const open = p.forced !== null ? p.forced : i === cur;' src`, in `switchTo` ~429. Each switch rewrites `rheo-panel-folded` (hat and body), `rheo-panel-strip` and the offsets from `forced` or the current index. There is no per-panel manual state today.
- The pattern to copy for manual state is the row folds: `rg -n -F 'const want = (li, f) => (f.manual !== null ? f.manual : f.base || path.has(li));' src` (~499). A manual row toggle sets `f.manual` (~802) and overrides scroll-driven opening.
- Narrow-screen tap-to-open on a strip title: `rg -n -F 'p.link.addEventListener("click"' src` (~828). Leave it working.

## Steps

1. Run `just bump contents-panel 0.2.2 0.2.3` from the repo root. Then set `"version"` in `contents-panel/0.2.3/package.json` to `0.2.3` by hand (`bump` does not do it). Edit nothing under `0.2.1/` or `0.2.2/`.
2. In `panel.typ`'s hat, emit `<button class="rheo-panel-toggle" type="button" aria-expanded="…" aria-label="Sections of <title>">` as the hat's LAST child, after `a.rheo-panel-top` when that exists. Emit it only when the panel has a body with at least one row and `open` is not `false`. `aria-expanded` is `"false"` when the panel is folded at build time, else `"true"`. Add no new `panel()` parameter: like the row arrow, the chapter arrow appears whenever there is something to unfold.
3. In `contents.css`, draw `.rheo-panel-toggle` with the same glyph, size and rotation rules as `.rheo-contents-toggle`. It is rotated (open) when the hat lacks `rheo-panel-folded`. Keep it at the hat's right end. When `a.rheo-panel-top` is present, the toggle sits after it, so both stay visible without overlapping. Exempt the toggle from `.rheo-panel-strip > * { display:none }` in row-mode strips (`[data-strips="row"]`). Lay out the row strip so the title keeps its one-line ellipsis and the arrow sits at the right, within the strip's existing height. Strip offsets in check block 14 are measured, so do not change that height.
4. In `contents.js` `setup()`, add `manual: null` to each panel record. Wire a click handler on each `.rheo-panel-toggle` for EVERY panel in `allPanels`, not only live ones, and attach it with the per-aside `AbortController` signal that 0.2.2 introduced. On click:
   - compute `open` as the opposite of the hat's current folded state;
   - set `p.manual = open`;
   - toggle `rheo-panel-folded` on hat and body;
   - remove `rheo-panel-strip` from the hat when opening; when closing, re-add it only if the stack has strips;
   - set the button's `aria-expanded`;
   - call the existing `kick()`, so offsets are re-measured;
   - call `preventDefault` and `stopPropagation`, so the click never reaches the title link.
5. In `switchTo`, change the open decision to `p.manual !== null ? p.manual : p.forced !== null ? p.forced : i === cur`. A manual unfold or fold then survives scroll-driven following, as row toggles do. Also set the toggle's `aria-expanded` wherever `switchTo` folds or unfolds a panel.
6. Leave the narrow-screen tap-to-open handler (~828) as it is, but make it also set `p.manual = true` and the toggle's `aria-expanded`, so the arrow agrees with what it opened.
7. Run `just build`, since `dist/lib.js` is what ships.
8. Readme: in the section "A book: states, folding and following", add a short paragraph: every panel with rows gets a fold arrow on its hat (and on its strip); the reader's choice holds until they change it, even on a live stack. In the `panel` parameter prose ("Rows as data: `panel` and `entries:`"), note that `open: false` panels get no arrow.
9. In `demo/rheo/check.sh`, add a block `# 17. CHAPTER FOLD ARROWS` after block 16, in the same python-in-bash style, with `fail(...)`/`note(...)`:
   - Static: on `book-2.html`, every hat whose body has rows carries exactly one `rheo-panel-toggle`. A folded hat's toggle has `aria-expanded="false"`.
   - Through `stack-test.js` (skip with a note when chromium is absent, like 14–16):
     - clicking a folded panel's toggle makes its body visible;
     - scrolling to switch the current panel leaves it open;
     - clicking the toggle again hides the body.

## Non-goals

- No new `panel()`/`stack()`/`contents()` parameter, and no option to turn the arrow off.
- Do not change row (`li`) toggles, `fold:` semantics, the `top` arrow's look, or strip heights.
- Do not persist fold state across page loads (no localStorage).
- Do not edit `0.2.1/` or `0.2.2/`, and do not touch bower. Bower picks 0.2.3 up through its own bird once the release exists.
- Do not cut the release or push. Releasing is the human's job.

## Verify

1. `cd contents-panel/0.2.3 && just check` passes, including block 17. Report whether the chromium parts ran or were skipped.
2. `rg -n -F 'rheo-panel-toggle' contents-panel/0.2.3/src` shows hits in `panel.typ`, `contents.css` and `contents.js`.
3. `just check-versions` (repo root) passes.
4. Manual, for the human after landing: open `contents-panel/0.2.3/demo/rheo/build/html/book-2.html`, unfold a folded chapter by its arrow, scroll through another chapter, and see that the unfolded one stays open.