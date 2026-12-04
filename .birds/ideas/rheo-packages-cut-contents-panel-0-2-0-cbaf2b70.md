---
id: rheo-packages-cut-contents-panel-0-2-0-cbaf2b70
short-id: cb
title: Cut contents-panel 0.2.0
created-at: 2026-12-04T14:27:19+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps: []
closed: true
closed-at: 2026-12-04T14:39:38+01:00
---
Touches: contents-panel/0.2.0/typst.toml, contents-panel/0.2.0/package.json, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/panel.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/demo/rheo/rheo.toml, contents-panel/0.2.0/demo/rheo/check.sh, contents-panel/0.2.0/demo/rheo/content/

## Goal

Create `contents-panel/0.2.0/` as an exact copy of `contents-panel/0.1.1/` with its version moved to 0.2.0, so the later 0.2.0 birds have a directory to change while 0.1.1 stays as released. No behaviour changes in this bird.

## Background (shared by the contents-panel 0.2.0 birds)

All paths are relative to the repo root `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` first.

`@rheo/contents-panel` draws a contents box beside a web page (rheo's HTML output, written in Typst plus one JS module and one stylesheet). In 0.1.1 one call, `#show: contents.with(..)`, queries the page's own headings (or rookery `idea`s), emits an anchor before each, and draws ONE fixed `<aside class="rheo-panel-aside">` holding a flat list of `<a class="rheo-contents-link">` rows. The row for the section being read fills with scroll progress; passed rows stay marked.

0.2.0 is a version with breaking changes, built so that a site can show a VERTICAL STACK OF PANELS, one per page of a book, in one box beside the text: the current page's panel open and tracking reading, earlier pages marked read, later pages faint, all folded to their titles ("hats"). bower's HTML book (a separate repo) will replace its top chapter bar with such a stack, and the abstractions must stay generic enough for waterline's two sites, ohrg.org and weeknotes.ohrg.org. Those sites call `contents.with(reserve: none, breakpoint: none, offset-selector: ".site-header", align-selector: "[data-rookery='tab']", wrap: gutter.with(sticky: true))` (weeknotes adds `separator: idea`), and build a two-panel column of `frame(..)` prose panels on their index pages. They stay on 0.1.1 until they choose to migrate, so 0.2.0 may rename things, but every capability they use must still exist: `wrap:`, `separator: idea` and heading modes, `offset-selector`/`align-selector`, `breakpoint: none`, `reserve: none`, `frame` for a panel with no list, and the panel going static with its hat hidden inside `[data-rookery="window"]` and `.rookery-search-preview`.

The design was prototyped in `docs/spikes/contents-stack/` (`stack.html` plus `readme.md`, which records what was measured). Read the readme before any behaviour work; the facts that matter are restated in each bird.

The work is cut into five birds, in order: (1) cut the 0.2.0 directory; (2) panels from supplied entries, rendered as a tree; (3) a stack that places one or more panels; (4) panel states, folding and the stack's scroll; (5) contents-panel in CI. Each later bird assumes the earlier ones landed.

`just check` inside `contents-panel/0.2.0/` builds `dist/` (pnpm, vite), compiles `demo/rheo` with rheo, and runs `demo/rheo/check.sh`, which asserts on the built HTML and drives headless `chromium` (on PATH here) for runtime checks. The demo resolves the package from THIS checkout through `[packages.rheo] path = "../../../.."` in `demo/rheo/rheo.toml`, so it sees a flight's edits. Never touch `~/.cache/typst/packages`, which is machine-wide.

## Steps

1. From the repo root run `just bump contents-panel 0.1.1 0.2.0`. The recipe (anchor: `rg -n '^bump PKG OLD NEW' Justfile`, one hit) copies the directory without `dist/`, `node_modules/`, `.direnv/` or `build/`, rewrites `@rheo/contents-panel:0.1.1` to `0.2.0` and `contents-panel/0.1.1` path forms inside the new directory, sets the manifest's `version`, and runs `just check-versions`. Read its output: it lists sibling pins it did NOT rewrite.
2. The recipe does not touch `package.json`. Set `"version": "0.2.0"` in `contents-panel/0.2.0/package.json` (anchor: `rg -n '"version"' contents-panel/0.2.0/package.json`).
3. Confirm `contents-panel/0.2.0/demo/rheo/rheo.toml` still has `[packages.rheo]` with `path = "../../../.."`, so the 0.2.0 demo builds from this checkout. Confirm every demo page under `contents-panel/0.2.0/demo/rheo/content/` now imports `@rheo/contents-panel:0.2.0`.
4. In `contents-panel/0.2.0/readme.md`, change every `0.1.1` that names this package's version to `0.2.0`, and add a section `## Migrating from 0.1.1` near the end with one sentence saying the later 0.2.0 changes are listed there. Later birds append the rows.

## Non-goals

- No change to `contents-panel/0.1.1/` or `0.1.0/`.
- No change to any source behaviour, CSS or JS beyond version strings.
- Do not create a link in `~/.cache/typst/packages`. That is the human's step, below.
- Do not edit `.github/workflows/`. Another bird adds contents-panel to CI.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages && just check-versions` prints `check-versions OK`.
2. `cd contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`.
3. `cd contents-panel/0.1.1 && just check` still exits 0.

## Follow-up for the human, after landing

Projects outside this repo, bower's books included, resolve `@rheo/contents-panel:0.2.0` from `~/.cache/typst/packages/rheo/contents-panel/0.2.0`. No such directory exists yet. Link it to this checkout, as `CLAUDE.md` describes for a new version: `ln -s /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 ~/.cache/typst/packages/rheo/contents-panel/0.2.0`.