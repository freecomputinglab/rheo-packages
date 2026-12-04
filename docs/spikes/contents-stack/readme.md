# Spike: a stack of contents panels

`stack.html` is a standalone prototype (inline CSS and JS, no libraries) of the sidebar
planned for `@rheo/contents-panel` 0.2.0: one fixed box with its own scroll, holding one
panel per page of a book, the current one open on the reader's position and the rest
folded to their hats. It was built and measured on 2026-12-04 against Chromium 158 to
settle the riskiest parts of the design before the work was ticketed. It is a reference,
not a component: nothing imports it.

![The prototype at a mid-chapter scroll position](stack.png)

## Running it

Open `stack.html` in a browser. Query parameters switch its behaviours: `?fold=N` (the
fold level, default 2), `?cur=N` (which chapter is current), `?nested` (the broken
nested markup, as a negative control), `?grid` (the `grid-template-rows` fallback instead
of `interpolate-size`), `?nocomp`, `?nofollow`, `?nomotion`, and `?selftest`, which
scrolls the page itself and writes a JSON report into `<pre id="REPORT">`.

    ./run.sh "selftest&fold=3" report.json   # headless self-test
    python3 show.py report.json              # one line per scroll step

`shot.mjs` takes a screenshot of a scrolled page over the Chrome DevTools protocol, for
the reason below. Start `chromium --headless=new --remote-debugging-port=9333` first,
then `node shot.mjs "file://$PWD/stack.html" out.png 9100`.

## What it established

**Sticky hats pile at both ends only if each hat is a direct child of the scroller.**
Every hat is `position: sticky` with both a `top` and a `bottom`, so it sticks to
whichever edge it would otherwise leave by. That only works if the hat's containing
block is the whole stack: a panel that generates a box of its own clamps its hat inside
that box (`?nested` shows hats floating mid-stack). So a stack is a flat run of hat,
tree, hat, tree inside the scroller, or panels with `display: contents`; the flat form
avoids `display: contents`' accessibility quirks. Each hat's offsets are a pure function
of its position and the heights of the hats before and after it, so they can be written
at build time, with no script, provided every hat has an exact `border-box` height.

**Distant hats shrink to strips.** A hat more than two pages from the current one is a
6px strip whose title appears on hover (`::after { content: attr(data-label) }`, anchored
to the top for earlier pages and the bottom for later ones so it never clips). Padding
must live inside a folded tree, not on its wrapper, or every folded panel leaks it.

**Folding at a level, opening the active path.** A row is open if its level is below the
fold level, or it is on the active path (the active row's strict ancestors), or the
reader opened it. The new path opens in the same frame; the old one closes 200ms later,
re-checked when the timer fires, so a reader hovering on a boundary does not make rows
flap. Height animates with `interpolate-size: allow-keywords`; an `@supports not` block
falls back to `grid-template-rows: 0fr` → `1fr`. Both work. Closed trees also take
`visibility: hidden` (with a delayed transition) so their links leave the tab order, and
`prefers-reduced-motion` turns the animation off.

**Scroll compensation has to run every frame.** When rows above the active one fold, the
active row moves; the stack's `scrollTop` is corrected each animation frame by
`(offset now − offset last frame) + (scrollTop now − scrollTop last frame)`, which
separates layout shift from scrolling without tracking where the shift came from. The
new active row's offset is measured before its class is added, so the first frame is
covered. With compensation the active row's largest single-frame jump was 14px (the row
switch itself) and it settled within 3.4px of its line; without it, 143px and 112px.
Compensating only when the 250ms animation ends leaves the row visibly drifting for the
whole animation.

**Following the reader.** Each frame the stack eases toward putting the active row on a
focal line a third of the way down (`scrollTop += 0.14 × distance`, snapping under
0.5px). It runs after compensation in the same frame, and the two compose with no
jitter. Scrolling the stack by hand (wheel, touch, pointer down, which also catches the
scrollbar) pauses following; the next scroll of the page resumes it, easing back. The
stack needs `overscroll-behavior: contain`, or scrolling past its ends scrolls the page
and resumes following at once. Near the end of a chapter the active row sits below the
focal line, because the stack cannot scroll further; that is expected.

**Order of work per frame:** update the active row → expire pending closes → compensate
→ follow. One `requestAnimationFrame` loop, stopped when nothing is moving.

**A manual disclosure sticks.** A row the reader opens stays open as the active path
moves on; one they close stays closed even on the path. On a static site this resets
with each page, which is the "until they leave the chapter" behaviour for free.

## Testing gotchas

Headless Chromium under `--virtual-time-budget` runs only one animation frame and fires
no `scroll` events, so a test must shim `requestAnimationFrame` with
`setTimeout(…, 16)` and poll `scrollY` instead of listening for `scroll`; CSS
transitions do advance under virtual time. A self-test of about thirty steps needs a
budget of 60s or more. `--screenshot` of a scrolled page comes out blank, whether the
scroll comes from a fragment, a parameter or virtual time; `shot.mjs` scrolls and
captures over the DevTools protocol instead.

## Not prototyped

Below the breakpoint (where there is no room beside the text) the planned stack drops
into the flow above the article with only the current panel open; the prototype does
not cover it. Compensation anchors on the active row even while the reader has paused
following to look elsewhere in the stack; anchoring on the topmost visible row in that
case would be better.
