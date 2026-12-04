---
id: rheo-packages-build-panels-from-supplied-entries-as-a-f3fa3096
short-id: f3
title: Build panels from supplied entries as a tree
created-at: 2026-12-04T14:27:19+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-cut-contents-panel-0-2-0-cbaf2b70
closed: true
closed-at: 2026-12-04T14:43:23+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/panel.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/src/contents.js, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/entries.typ, contents-panel/0.2.0/demo/rheo/content/entries-target.typ, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

In `@rheo/contents-panel` 0.2.0, separate a panel's DATA from where it comes from, and draw its rows as a TREE rather than a flat list:

- **New function `panel(..)`.** It draws one panel (hat plus rows) from a caller-supplied array of entries, without querying the page.
- **Entries on `contents`.** `contents(..)` keeps querying the page by default but builds its rows through the same code, and takes a new `entries:` argument that replaces the query.
- **Nested rows.** Rows become nested lists, so a later bird can fold them.

This is what lets a site draw a panel for ANOTHER page, which the stack needs: bower will pass each chapter's sections as data.

## Background (shared by the contents-panel 0.2.0 birds)

All paths are relative to the repo root `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` first.

`@rheo/contents-panel` draws a contents box beside a web page (rheo's HTML output, written in Typst plus one JS module and one stylesheet). In 0.1.1 one call, `#show: contents.with(..)`, queries the page's own headings (or rookery `idea`s), emits an anchor before each, and draws ONE fixed `<aside class="rheo-panel-aside">` holding a flat list of `<a class="rheo-contents-link">` rows. The row for the section being read fills with scroll progress; passed rows stay marked.

0.2.0 is a version with breaking changes, built so that a site can show a VERTICAL STACK OF PANELS, one per page of a book, in one box beside the text: the current page's panel open and tracking reading, earlier pages marked read, later pages faint, all folded to their titles ("hats"). bower's HTML book (a separate repo) will replace its top chapter bar with such a stack, and the abstractions must stay generic enough for waterline's two sites, ohrg.org and weeknotes.ohrg.org. Those sites call `contents.with(reserve: none, breakpoint: none, offset-selector: ".site-header", align-selector: "[data-rookery='tab']", wrap: gutter.with(sticky: true))` (weeknotes adds `separator: idea`), and build a two-panel column of `frame(..)` prose panels on their index pages. They stay on 0.1.1 until they choose to migrate, so 0.2.0 may rename things, but every capability they use must still exist: `wrap:`, `separator: idea` and heading modes, `offset-selector`/`align-selector`, `breakpoint: none`, `reserve: none`, `frame` for a panel with no list, and the panel going static with its hat hidden inside `[data-rookery="window"]` and `.rookery-search-preview`.

The design was prototyped in `docs/spikes/contents-stack/` (`stack.html` plus `readme.md`, which records what was measured). Read the readme before any behaviour work; the facts that matter are restated in each bird.

The work is cut into five birds, in order: (1) cut the 0.2.0 directory; (2) panels from supplied entries, rendered as a tree; (3) a stack that places one or more panels; (4) panel states, folding and the stack's scroll; (5) contents-panel in CI. Each later bird assumes the earlier ones landed.

`just check` inside `contents-panel/0.2.0/` builds `dist/` (pnpm, vite), compiles `demo/rheo` with rheo, and runs `demo/rheo/check.sh`, which asserts on the built HTML and drives headless `chromium` (on PATH here) for runtime checks. The demo resolves the package from THIS checkout through `[packages.rheo] path = "../../../.."` in `demo/rheo/rheo.toml`, so it sees a flight's edits. Never touch `~/.cache/typst/packages`, which is machine-wide.

## The entry shape

An entry is a dictionary: `(title: content | str, target: str | label, depth: int, number: content | str | none, id: str | none)`. Only `title`, `target` and `depth` are required.

- **`depth`** is 1 for top-level rows, 2 for their children, and so on. An entry deeper than the previous one by more than one is treated as exactly one level deeper.
- **`target`** is where the row links:
  - A string is used as the `href` verbatim, e.g. `"#intro"` or `"other.html#x"`.
  - A Typst `label` is resolved by Typst and rheo, across pages too. In a rheo bundle a link to a label on another page exports as `<page>.html#loc-N`; bower's own cross-page references already rely on this.
- **`number`** is drawn in the number column, if present.
- **`id`**, if present, is the id the row reports for itself. It is used for the page's own entries, whose anchors this package emits.

## Steps

1. **`panel` in `src/lib.typ`.** Add `#let panel(entries: (), title: none, href: none, min-entries: 1, top: false, aria-label: auto, rookery: false)`, documented in the parameter-comment style used above `#let contents(` (anchor: `rg -n '^#let contents\(' contents-panel/0.2.0/src`, one hit).
   - It returns the panel's content: the hat (via `frame`'s hat markup, with `title`), then the row tree.
   - `href`, when given, makes the hat's title a link, which a stack uses for "go to that page".
   - With fewer than `min-entries` entries it returns `none`. `min-entries: 0` draws a hat with no rows.
   - In this bird `panel` is drawn only through `contents`. A later bird adds `stack` to place panels.
2. **The tree.** Replace the flat row builder (anchor: `rg -n 'let box-of\(all' contents-panel/0.2.0/src`, one hit; the row element is at `class: "rheo-contents-link" +`) with:
   - **The list:** `<ol class="rheo-contents-list">` holding one `<li class="rheo-contents-item" data-level="N">` per entry.
   - **The item:** each item holds a row element `<span class="rheo-contents-link">`, followed, when the entry has children, by a nested `<ol class="rheo-contents-children">`.
   - **The link:** the row element holds an `<a>` made with Typst's `link(target)[..]`, containing the number span (`rheo-contents-num`) and the label span (`rheo-contents-label`).
   - **Why a `<span>` around the `<a>`:** `link()` renders a bare `<a>` that takes no attributes, so classes and data attributes go on the wrapping span. rookery's `src/permalink.typ` records the same fact, verified empirically.
   - **One shape for both kinds of target:** use it for string and label targets alike, so CSS and JS see a single structure.
   - **`data-level`:** it is the entry's depth in the tree, not the source heading level.
3. **`contents` builds through `panel`.** Inside `contents`:
   - **Its own entries:** `resolve()` (anchor: `rg -n 'let resolve\(\) = \{' contents-panel/0.2.0/src`) still collects the page's own entries and emits their anchors as in 0.1.1. Convert them to the entry shape: `target: "#" + id`, `depth` = the entry's position in `levels` + 1, with no flattening into two rungs, so `_rung` (anchor `rg -n '^#let _rung\(' contents-panel/0.2.0/src`) can go, and `number` from `number-of`/`numbered` as before.
   - **Drawing:** render them with `panel(..)`.
   - **The `entries:` override:** add an `entries: auto` parameter. When it is an array, use it instead of the query and emit no anchors, since the caller's targets already exist.
   - **Everything else:** keep all other 0.1.1 parameters and behaviour: placement, `wrap`, `breakpoint`, `reserve`, `separator: idea`, window and search-preview static modes.
4. **CSS (`src/contents.css`).** Restyle for the tree:
   - **Indentation:** each `.rheo-contents-children` indents its rows as `.rheo-contents-sub` did (`rg -n '^\.rheo-contents-sub \{' contents-panel/0.2.0/src`), with the same subsection thread and tick (the `::before`/`::after` rules after it), now drawn on nested lists at any depth.
   - **Rows:** the number column and the ellipsised label stay on `.rheo-contents-link`, with `.rheo-contents-link > a` carrying the colour, hover, `.active` and `.passed` styles.
   - **Lists:** reset list styles (`list-style: none`, zero padding and margin) on both `ol` classes.
   - **Removed:** delete `.rheo-contents-sub`.
5. **JS (`src/contents.js`).** Collect sections from `.rheo-contents-link > a` (anchor: `rg -n 'const sections = \[\]' contents-panel/0.2.0/src`), reading `data-level` from the closest `.rheo-contents-item`.
   - The `active`, `passed` and `--rheo-contents-progress` updates apply to the `.rheo-contents-link` span.
   - The runtime hiding of rows whose target has no layout box hides the `.rheo-contents-item`.
   - Progress geometry, click-to-scroll and the active-row centring (anchor `list.scrollTo`) are unchanged.
   - An `href` that is not a same-page fragment (another page) is skipped for progress, exactly as 0.1.1 skips it.
6. **Demo.** Add `demo/rheo/content/entries-target.typ`: a short page with two headings `= Alpha <alpha>` and `= Beta`. Add `demo/rheo/content/entries.typ`, with `#show: contents.with(entries: (..))` passing four entries:
   - `(title: [One], target: "#one", depth: 1, number: "1")`
   - `(title: [One a], target: "#one-a", depth: 2, number: "1.1")`
   - `(title: [Alpha elsewhere], target: <alpha>, depth: 1, number: "2")`
   - `(title: [Deep], target: "#deep", depth: 4)`, which must land at depth 2 under "Alpha elsewhere".

   Give the page headings or anchors with ids `one`, `one-a` and `deep`. Add both pages to the static loop in `check.sh` (anchor `rg -n 'for f in index.html sections.html' contents-panel/0.2.0/demo/rheo/check.sh`).
7. **check.sh.** Rewrite every existing assertion that assumed flat rows (direct `<a>` children of `.rheo-contents-list`, `rheo-contents-sub`) to the tree shape, keeping what each one asserts. Add assertions on `entries.html`:
   - the "One a" item is inside a `rheo-contents-children` list under "One";
   - "Deep" is at `data-level="2"`;
   - the "Alpha elsewhere" row's `<a href>` ends in `entries-target.html#` followed by an id;
   - no `rheo-contents-anchor` is emitted on the page.
8. **readme.** Document `panel(..)`, the entry shape, the `entries:` argument, `min-entries`, and the tree markup. Append rows to `## Migrating from 0.1.1`:
   - Rows are nested `li > span.rheo-contents-link > a` in `ol.rheo-contents-list`, so a stylesheet that assumed `.rheo-contents-list > a` (e.g. waterline's `:has(.rheo-contents-list > a:only-child)` rule hiding one-row panels) should use `min-entries: 2` instead.
   - `.rheo-contents-sub` is gone; depth is `data-level` and nesting.
   - `levels:` no longer flattens depth three and deeper into the second rung; each level is a real tree level.

## Non-goals

- No stack, no panel states, no folding, no stack scrolling. Those are later birds.
- Do not change placement (fixed, seated, pinned, `reserve`, `breakpoint`) or `frame`'s parameters.
- Do not touch `contents-panel/0.1.1/`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`, including the new `entries.html` assertions and the rewritten ones.
2. `just check-versions` at the repo root still prints `check-versions OK`.