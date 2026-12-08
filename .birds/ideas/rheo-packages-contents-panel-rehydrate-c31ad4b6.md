---
id: rheo-packages-contents-panel-rehydrate-c31ad4b6
short-id: c3
title: contents-panel rehydrate
created-at: 2026-12-08T14:31:14+01:00
priority: 3
labels:
- feat-rehydrate-contents-panel
deps: []
closed: true
closed-at: 2026-12-08T17:31:20+01:00
---
## Goal

Make `contents-panel` safe for rheo's dev-server **morph**, in a new version **0.2.2**, so pages that use it update in place after a rebuild instead of fully reloading. Bower's HTML book (which imports `@rheo/contents-panel`) needs this so its in-page editor survives a save; any other rheo book benefits too (scroll and fold state kept on save).

rheo morphs a page only when **every** `<script src>` carries `data-rheo-rehydrate`, which a package gets by declaring `js_rehydrate = true`. After a morph, rheo runs each function in `window.__rheoRehydrate`. Read the contract first: `/home/lox/code/_fcl/rheo/docs/contract.md`, section "Dev-server rehydrate protocol" (`rg -n 'Dev-server rehydrate protocol' /home/lox/code/_fcl/rheo/docs`), and `/home/lox/code/_fcl/rheo/crates/html/src/live/live-reload.js`.

Touches: contents-panel/0.2.2/, .github/workflows/check.yml

## Release mechanics (from this repo's Justfile and CLAUDE.md)

- Released version directories are never edited: CI cuts a tag per manifest. Start with `just bump contents-panel 0.2.1 0.2.2` (`rg -n -F 'bump PKG OLD NEW:' Justfile`). It copies the dir (pruning dist/node_modules/build), rewrites `@rheo/contents-panel:0.2.1` specs and `contents-panel/0.2.1` paths, sets `version` in `typst.toml`, rewrites `.github/workflows/check.yml`, and runs `check-versions`.
- It does NOT update `contents-panel/0.2.2/package.json` `"version"` — set it to `0.2.2` by hand. Grep the new dir for any remaining `0.2.1` (`rg -n '0\.2\.1' contents-panel/0.2.2 --glob '!node_modules' --glob '!dist'`) and fix prose/labels that should say 0.2.2.
- All following edits are in `contents-panel/0.2.2/` only.

## Model to follow

`slides/0.1.1/src/lib.ts` (`rg -n -F 'globalThis.__rheoRehydrate ??= []' slides`) registers a hook with the raw global and no import. Do the same. Do NOT import `@rheo/rehydrate` from npm: `[tool.rheo.source.html]` loads `src/contents.js` unbundled as a module, so an npm import would break source mode. Do not use `justify` as a template (its source registers no hook).

## What boots today (anchors in `contents-panel/0.2.1/src/contents.js`, one hit each; same text in the 0.2.2 copy)

- `const start = () =>` (~929) runs `querySelectorAll(STACK).forEach(setup)`; `document.addEventListener("DOMContentLoaded", start)` (~932) is the only boot path. All state is per-stack closure state inside `function setup(aside)` (~34); there is no module-level state beyond the `STACK` constant.
- Re-running `setup` today would double: `window.addEventListener("scroll", kick` (~913), `window.addEventListener("resize", () => {` (~914), `new MutationObserver(() => {` (~905, watches `data-autofold` on the aside), the rAF loop (`kick` restarts `tick`), and element listeners `foldButton.addEventListener("click"` (~901), `scroller.addEventListener("transitionend", settle)` (~886) + `transitioncancel`, `toTop.addEventListener("click"` (~450), `scroller.addEventListener("click", (e) => {` (~792), `scroller.addEventListener(type` (~550, wheel/touch/pointer), `p.link.addEventListener("click"` (~828), `link.addEventListener("click", (e) => {` (~849).
- State a morph reverts (written at boot): `aside.classList.add("rheo-stack-ready")` (~769, enables transitions), `rheo-panel-seated`/`--rheo-panel-x` (~288–289), `rheo-panel-stuck`/`-pinned` (~201, 209), panel `el.dataset.state = state` and its classes (~432–441), `aside.classList.toggle("rheo-stack-folded", f)` (~894) with the fold button's aria attributes, `li.classList.toggle("rheo-contents-open", open)` (~501), inline custom properties (`--rheo-panel-top` ~232, `--rheo-contents-page-progress` ~614, `--rheo-contents-progress` ~694), link `passed`/`active` (~692–693).
- `data-autofold` is written by another package's script (bower's docsite `notes.js`), read here at `let auto = aside.dataset.autofold` (~875). Keep reading it live.

## Steps

1. Run the bump and fix `package.json` as above.
2. In `setup(aside)`: keep one `AbortController` per aside (a `WeakMap` from aside to controller at module level is fine — it is releasable, not write-once). At the top of `setup`, abort the aside's previous controller and create a new one.
3. Pass `{ signal }` to every listener listed above (merge with existing options). Disconnect the `MutationObserver` on abort. Make the rAF `tick` stop when its pass's signal is aborted (check `signal.aborted` at the top of each frame).
4. Window-level listeners are per aside today; keep them per aside but under that aside's signal, so a replaced aside's listeners die with it.
5. Preserve reader state across a re-wire where the DOM can carry it: store the reader's fold choice (`let user = null`, ~874) on the aside (e.g. `aside.dataset.userFold`) — a morph reverts attributes to the build output, so ALSO keep it in a `WeakMap` keyed by the aside and re-apply on re-setup when the aside survived. Re-add `rheo-stack-ready` immediately (not on the first frame) when re-setting up an aside that was already ready, so transitions don't animate in again.
6. Register: after the boot path, `(globalThis.__rheoRehydrate ??= []).push(start);`. `start` must stay idempotent: calling it N times leaves exactly one set of listeners per stack.
7. `typst.toml`: add `[tool.rheo]` with `min_version = "0.6.4"` directly ABOVE `[tool.rheo.html]` (it must precede the subtables — see the comment in `rehydrate/0.1.0/typst.toml`), and `js_rehydrate = true` in BOTH `[tool.rheo.html]` and `[tool.rheo.source.html]` (rheo merges the source block over the release block key by key).
8. Bump the demo's `demo/rheo/rheo.toml` rheo `version` from `0.6.0` to `0.6.4` so the demo exercises the declaration.
9. readme: one paragraph saying the panel supports the morph protocol and needs rheo ≥ 0.6.4 for it (older rheo ignores the key).

## Non-goals

- Do not edit `contents-panel/0.2.1` or any other released directory.
- Do not change the panel's look or reading behaviour.
- Do not migrate other packages; do not fix `justify`'s missing hook here (file it separately if you notice it matters).
- Do not cut the release, push, or create a tag — the human does that.

## Verify

1. `just check-versions` passes.
2. `cd contents-panel/0.2.2 && just check` passes (builds dist, compiles the demo, runs `demo/rheo/check.sh`).
3. `grep -q 'data-rheo-rehydrate' contents-panel/0.2.2/demo/rheo/build/html/index.html` (find the demo's actual HTML output dir from its Justfile if this path is wrong, and grep there).
4. `grep -q '__rheoRehydrate' contents-panel/0.2.2/dist/lib.js`.
5. Manual, for the human after landing: `rheo watch contents-panel/0.2.2/demo/rheo --open`, edit a demo page — the page updates without a reload; scroll position and the stack's fold state are kept; in DevTools `getEventListeners(window).scroll.length` stays constant after several saves.

## After landing (human)

Release `contents-panel-0.2.2`, then bower's docsite import (`@rheo/contents-panel:0.2.1` in `packages/docsite/0.1.0/src/lib.typ`) is bumped by the parked bower bird `bower-contents-panel-0-2-2-import-40d2c868` (in /home/lox/code/_fcl/bower).