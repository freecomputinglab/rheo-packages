---
id: rheo-packages-head-a-stack-with-a-contents-bar-ee74ae14
short-id: ee
title: Head a stack with a contents bar
created-at: 2026-12-04T15:42:59+01:00
priority: 3
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-let-a-stack-sit-still-with-grey-strips-3fe12abd
closed: true
closed-at: 2026-12-04T15:44:53+01:00
---
Touches: contents-panel/0.2.0/src/lib.typ, contents-panel/0.2.0/src/contents.css, contents-panel/0.2.0/readme.md, contents-panel/0.2.0/demo/rheo/content/still.typ, contents-panel/0.2.0/demo/rheo/check.sh

## Goal

Give a stack of contents panels an optional small TOP BAR, above all its panels, as on https://anil.recoil.org/notes/ai-prepping (do not fetch it; its markup and style are copied below). The bar reads, left to right: a short icon in the accent colour, a label (bower will pass "contents"), and, pushed to the right edge, a small up-arrow link back to the top of the page. The operator asked for it for bower's one-page book, with the same `>_` icon as the reference.

All paths are relative to `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md`, then `contents-panel/0.2.0/readme.md` section `## Stacks`.

## The reference, copied

Markup: `<div class="sidebar-meta-header"><span class="sidebar-meta-prompt">&gt;_</span> contents<a href="#intro" title="Top" class="toc-top"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5l0 14"/><path d="M18 11l-6 -6"/><path d="M6 11l6 -6"/></svg></a></div>`

Style: header `display: flex; align-items: center; gap: .25rem; padding: .3rem .5rem; font-family: <monospace>; font-size: .72rem; line-height: 1.5;` a surface background slightly darker than the box, a 1px border, the accent on the left edge as 2px, `border-radius: 3px` (it sits on its box in the reference: `3px 3px 0 0` and a bottom rule); the icon `color: <accent>; font-weight: 600`; the label in a secondary (muted) text colour; the arrow `margin-left: auto; display: inline-flex;` secondary colour, accent on hover.

## Facts

- **Stack markup.** `#let stack(` in `src/lib.typ` emits `<aside class="rheo-stack">` holding `<nav class="rheo-stack-scroll">` (anchor: `rg -n -F 'html.elem("nav", attrs: (class: "rheo-stack-scroll"' contents-panel/0.2.0/src`, one hit), inside which hats and bodies are flat siblings. Its parameters end with `aria-label: "Contents",` (one hit in lib.typ). `contents` builds its stack at `let stack-of(own) = stack(` and passes stack options through.
- **An up arrow already exists** on hats with `top: true`: an `<a class="rheo-panel-top" href="#" title="Top" aria-label="Back to top">↑</a>` (anchor `class: "rheo-panel-top",` in `src/panel.typ`, one hit), styled in `contents.css` (`rg -n 'rheo-panel-top' contents-panel/0.2.0/src/contents.css`). Reuse its `href`, `title` and `aria-label`; draw the arrow as the reference's inline SVG.
- **Box styling** (from an earlier change): panels are closed boxes using `--rheo-panel-rule`, `--rheo-panel-hat-surface`, `--rheo-panel-accent`, `--rheo-panel-title-font` and `--rheo-panel-pad`. The bar should use the same properties so it matches.
- **A still stack** (from the change just before this one): `stack(.., scroll: false)` makes the scroller not a scroll container; hats are not sticky there. With `scroll: true` hats are sticky inside the scroller and their `top` offsets are sums of hat heights from the TOP of the scroller.
- **Demo:** `demo/rheo/content/still.typ` is a three-chapter one-page book with `live: true, compress: 0, scroll: false`, checked in `demo/rheo/check.sh`.

## Steps

1. **`stack(.., bar: none, bar-icon: none)`.** `bar` is content (the label, e.g. `[contents]`) or `none`; `bar-icon` is content shown before it (e.g. `">_"`) or `none`. Pass both through `contents`. Document both.
2. **Markup.** When `bar` is not none, emit inside `.rheo-stack`, BEFORE `nav.rheo-stack-scroll` (so it is outside the scroller and never scrolls away or offsets sticky hats): `<div class="rheo-stack-bar">` holding `<span class="rheo-stack-bar-icon" aria-hidden="true">` (when an icon is given), `<span class="rheo-stack-bar-label">`, and `<a class="rheo-stack-bar-top" href="#" title="Top" aria-label="Back to top">` with the reference's SVG (`stroke="currentColor"`, 12×12).
3. **CSS.** Style `.rheo-stack-bar` as the reference: flex row, `gap: .25rem`, `padding: .3rem .5rem`, `font-family: var(--rheo-panel-title-font)`, a small font size (relative to the panel's, about `.72rem` at the default), `background: var(--rheo-panel-hat-surface)`, `border: 1px solid var(--rheo-panel-rule)`, `border-left: 2px solid var(--rheo-panel-accent)`, `border-radius: 3px`, and a gap below it of `--rheo-stack-gap` before the first panel. Icon in the accent at weight 600; label in a muted colour (the unread title colour); top link `margin-left: auto`, muted, accent on hover, no underline. Respect `side: left` the way panels do (accent edge facing the prose).
4. **Height budget.** For `scroll: true`, subtract the bar's height from the scroller's `max-height`, so the stack still fits the viewport. Add `--rheo-stack-bar-height` if that is cleanest.
5. **Hidden contexts.** Inside `[data-rookery="window"]` and `.rookery-search-preview`, where panels already go static with hats hidden, hide the bar too.
6. **Demo and checks.** In `still.typ` add `bar: [contents], bar-icon: ">_"`. In `check.sh`, static: `still.html` has exactly one `rheo-stack-bar`, it comes before `rheo-stack-scroll`, and it contains `contents`, `&gt;_` (or `>_`) and `rheo-stack-bar-top`; no other demo page has a bar. Keep every other assertion passing.
7. **readme.** Document the bar in `## Stacks`, with a short example.

## Non-goals

- No bar by default.
- No change to panels, strips, live switching or `scroll:`.
- Do not touch `contents-panel/0.1.1/` or `~/.cache/typst/packages`.

## Verify

1. `cd /home/lox/code/_fcl/rheo-packages/contents-panel/0.2.0 && just check` exits 0 and ends with `demo/rheo OK`, including the new `still.html` bar assertions.
2. `rg -n 'rheo-stack-bar' contents-panel/0.2.0/src/lib.typ contents-panel/0.2.0/src/contents.css` finds the markup and its styles.
3. The landing report describes an unscrolled headless screenshot of `still.html` showing the bar above the panels.