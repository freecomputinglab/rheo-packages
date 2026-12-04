---
id: rheo-packages-box-the-panels-with-padding-d3868684
short-id: d3
title: Box the panels with padding
created-at: 2026-12-04T15:25:37+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-switch-a-stack-s-panels-live-on-one-page-cabddc1c
closed: true
closed-at: 2026-12-04T15:35:42+01:00
---
Touches: contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

Restyle each panel in `@rheo/contents-panel` 0.2.0 as a CLOSED, more padded box, in place of today's frame with an open right-hand side, which the operator says is not working. Take the spacing and row treatment from the contents box at https://anil.recoil.org/notes/rumour-is-the-exploit (measured values below; do not fetch it). Also, as the operator asked: hide the stack's scrollbar, which covers the rows' fold arrows, and fill the CURRENT hat with the accent (the "dark purple" of bower's book) instead of outlining it.

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then the comments in `contents-panel/0.2.0/src/contents.css`: they record measured reasons for most values, so change a value only for this bird's look and keep the reasons that still hold.

## The reference, measured

The reference box (its CSS, values copied here):

- **Box:** `border: 1px solid var(--color-border)` (#e5e7eb light, #30363d dark) on all four sides, `border-left: 2px solid <accent>`, `border-radius: 3px`, `background: var(--color-surface)` (#f6f8fa / #161b22).
- **Header:** `padding: .3rem .5rem`, `background: var(--color-surface-alt)` (#f3f4f6 / #1c2128), `border-bottom: 1px solid var(--color-border)`, `border-radius: 3px 3px 0 0`, flex row with `gap: .25rem`, and an arrow-to-top link pushed right by `margin-left: auto`.
- **Body:** `padding: .35rem .5rem`; the list inside adds `padding: .25rem`.
- **Row:** `display: grid; grid-template-columns: minmax(1.1em, auto) 1fr; align-items: baseline; gap: .35em; padding: .1rem .3rem; border-radius: 3px; font-size: .72rem`.
- **Number:** monospace, `font-variant-numeric: tabular-nums; text-align: right`, muted colour.
- **Label, the "…":** one line, `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. A long title never wraps; it ends in an ellipsis inside the box's padding.
- **Sub-rows:** `padding-left: 1.55em; grid-template-columns: minmax(2.1em, auto) 1fr`; a 1px thread at `left: .6em` (opacity .45), a `.5em` tick at half height, and on the last sub-row the thread stops at half height.
- **Active row:** progress fill as a left-to-right gradient of a pale accent wash up to `--progress`, and the label underlined (`text-decoration-thickness: 1px; text-underline-offset: 2px`). Active and passed rows take the link colour.

## Facts (as the code stands)

- **Hats and bodies are flat siblings** inside `nav.rheo-stack-scroll`: a panel is a hat (`.rheo-panel-header`) followed by its body (`.rheo-panel-body`), so the box must be drawn by the two together: the hat carries the top and the sides' top part, the body the sides and the bottom. A FOLDED panel (class `rheo-panel-folded` on hat and body; the body is `display: none`) is its hat alone, which must then close the box on all four sides with all four corners rounded. A hat-only panel (no body) is the same.
- **Hat height is load-bearing.** `--rheo-panel-hat-height` (anchor `rg -n -- '--rheo-panel-hat-height: calc' contents-panel/0.2.0/src`, one hit) is the hat's exact border-box height; sticky offsets multiply it by counts of hats before/after. Any padding or border you add to the hat must be inside that calc, or sticky hats will overlap or gap.
- **Today's frame:** `.rheo-panel-body {` and `.rheo-panel-header {` (one hit each in `contents.css`); the frame colour is `--rheo-panel-border` (anchor `--rheo-panel-border: var(--rheo-panel-accent);`, one hit), and the hat's bottom pad and negative margin seat the body on the hat's rule (`--rheo-panel-hat-pad-bottom`).
- **Rows:** `.rheo-contents-label {` already ellipsises; `.rheo-contents-num {` is the number column. The row is `span.rheo-contents-link` holding an `<a>` with `display: contents`; hover/active/passed styles sit on the span. Sub-row threads and ticks are drawn on nested `.rheo-contents-children` lists.
- **States:** anchor `rg -n 'CURRENT: an accent outline' contents-panel/0.2.0/src/contents.css` (one hit) is the current-hat rule, scoped to stacks of more than one panel with `:not(:first-child:nth-last-child(2))`; read hats are `.rheo-panel-header[data-state="read"] {` (filled with `--rheo-panel-accent`); unread is faint. Strips (`.rheo-stack-scroll > .rheo-panel-strip {`) are 6px bars.
- **Rookery override block:** a block re-points the accent and border at rookery's variables (anchor `--rheo-panel-border: var(--idea-border-color`). Keep it working.
- **Scroller:** `.rheo-stack-scroll` has `overflow-y: auto`.
- **Checks:** `check.sh` asserts geometry at runtime (stack width, gap from the text, the hat title aligned with the rows' number column) and the book-2 states/fold/follow block `# 14. FOLD AND FOLLOW`. `just check` runs them in headless Chromium.

## Steps

1. **New custom properties** in the `:root`-level defaults block, each with a one-line comment: `--rheo-panel-rule` (the box's 1px border colour; default `color-mix(in srgb, currentColor 14%, transparent)`), `--rheo-panel-surface` (body background; default `color-mix(in srgb, currentColor 3%, transparent)`), `--rheo-panel-hat-surface` (hat background for unread and folded hats; default `color-mix(in srgb, currentColor 5%, var(--rheo-panel-page-bg))`, opaque because hats are sticky). In the rookery block, point `--rheo-panel-rule` at `var(--idea-border-color, var(--color-border, #e5e7eb))`.
2. **The closed box.**
   - Hat: `border: 1px solid var(--rheo-panel-rule); border-left: 2px solid var(--rheo-panel-accent); border-bottom-color: var(--rheo-panel-rule); border-radius: 3px 3px 0 0; padding: .3rem .5rem;` and `background: var(--rheo-panel-hat-surface)`.
   - Body: `border: 1px solid var(--rheo-panel-rule); border-top: 0; border-left: 2px solid var(--rheo-panel-accent); border-radius: 0 0 3px 3px; padding: .35rem .5rem; background: var(--rheo-panel-surface);` list inside `padding: .25rem`.
   - Folded or body-less hat: `border-radius: 3px` and a full bottom border.
   - Remove the old open-sided frame rules (the body's left+bottom-only rules, the hat's overhang/negative margins) that the box replaces, and their now-false comments.
   - Recompute `--rheo-panel-hat-height` from the new padding, line height and borders, so it is still the hat's exact border-box height.
3. **Rows** per the reference: grid with the number column `minmax(1.1em, auto)` (sub-rows `minmax(2.1em, auto)`), `gap: .35em`, `padding: .1rem .3rem`, `border-radius: 3px`; number monospace, tabular, right-aligned, muted; label single-line with ellipsis; sub-row thread at `.6em` and tick as above; active row underlined label plus the existing progress gradient. Keep the package's current row font size variable rather than hard-coding `.72rem`, and keep `.active`/`.passed` colours.
4. **Hat states.** Read: fill `--rheo-panel-accent`, title in `--rheo-panel-page-bg`. CURRENT (only in a stack of more than one panel, as now): the same fill and title colour, replacing the outline; update that rule's comment to say the operator chose a filled current hat. A hat title that is a link (`href:`) inherits the hat's colour in every state. Unread: `--rheo-panel-hat-surface` with the faint title. Strips keep their look.
5. **No scrollbar.** On `.rheo-stack-scroll` add `scrollbar-width: none;` and a `.rheo-stack-scroll::-webkit-scrollbar { display: none; }` rule, with a comment: the bar covered the rows' fold arrows. Keep `overflow-y: auto`.
6. **Fold arrows.** Make sure the `.rheo-contents-toggle` buttons sit inside the body's right padding, not under the box's edge.
7. **Geometry checks.** Keep every `check.sh` assertion passing. If the title-aligned-with-number-column check needs its tolerance or target edge changed because the hat now has `.5rem` side padding and the body `.5rem + .25rem + .3rem`, align them in CSS (the hat title's left edge should line up with the row numbers' left edge) rather than loosening the check.
8. **Look at it.** Build the demo and capture `book-2.html` and `side.html` unscrolled with headless Chromium (`--screenshot`, served over `python3 -m http.server`; scrolled screenshots come out blank, `docs/spikes/contents-stack/shot.mjs` captures one over DevTools). Check: every open panel is a closed rounded box, folded hats are closed boxes, sticky hats still stack with no gap or overlap, long labels end in "…", no scrollbar.
9. **readme.** Describe the box and the three new properties where the readme documents panel styling, the filled current hat, and the hidden scrollbar. Append rows to `## Migrating from 0.1.1`: the panel is a closed box (sites that styled the open frame's left/bottom rules should restyle), the current hat is filled, the scroller hides its scrollbar.

## Non-goals

- Do not copy the reference site's branding: no `>_` prompt glyph, no green accent, no fonts beyond a generic monospace stack for numbers.
- No change to markup, Typst, or `contents.js` behaviour. If a style needs a class the markup lacks, report it instead.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`.
2. `rg -n 'scrollbar-width: none' contents-panel/0.2.0/src/contents.css` finds a hit.
3. `rg -n -- '--rheo-panel-rule' contents-panel/0.2.0/src/contents.css` finds the definition and its uses.
4. The landing report describes the screenshots from step 8.