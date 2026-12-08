---
id: rheo-packages-fit-stack-to-window-6307cbdc
short-id: '630'
title: fit stack to window
created-at: 2026-12-08T19:17:32+01:00
priority: 3
labels:
- feat-fit-contents-panel
deps: []
closed: true
closed-at: 2026-12-08T20:12:01+01:00
---
Touches: contents-panel/0.2.1/src/lib.typ, contents-panel/0.2.1/src/contents.js, contents-panel/0.2.1/src/contents.css, contents-panel/0.2.1/readme.md, contents-panel/0.2.1/demo/rheo/content/fit.typ, contents-panel/0.2.1/demo/rheo/check.sh, contents-panel/0.2.1/demo/rheo/stack-test.js

All paths below are relative to the rheo-packages repository root (`/home/lox/code/_fcl/rheo-packages`, or the flight path you were given). Work only in `contents-panel/0.2.1/`. Version 0.2.1 is UNRELEASED, so it is edited in place: do not create a 0.2.2 directory.

## Goal

When the browser window is not tall enough to show a whole contents stack, the stack collapses its INACTIVE parts to thin **slivers** until it fits. It works one level at a time, from the top down:

1. **Fit level 1, the stack's top level (panels):** every non-current panel's hat becomes a grey bar strip (`--rheo-panel-strip-height`, 6px), even when the stack was built with `strips: "row"` (where those hats would otherwise be slim titled rows).
2. **Fit level 2:** additionally, every *inactive* contents row at `data-level="1"` becomes a sliver.
3. **Fit level k+1:** additionally, every inactive row at `data-level="k"`, and so on down to the deepest level in the stack.

The pass stops at the FIRST fit level at which the stack fits. A window tall enough for everything gets fit level 0: nothing changes.

The feature is opt-in: a new `stack(fit: true)` argument (default `false`), so stacks that don't ask for it behave exactly as before.

Two more rules:

- **A reader's explicit unfold always wins.** A contents row the reader opened with its fold arrow (`manual === true` in the `folds` map), and every row inside it, is never slivered. A chapter hat the reader opened (`p.manual === true` in the panel records) is never turned into a strip. If the stack still doesn't fit at the deepest fit level, because of an unfold or because the book is simply too long, the stack **scrolls**. Its scroller gets a height cap equal to the budget (below) and `overflow-y: auto`, *even when the stack was built with `scroll: false`*.
- **A sliver shows its title on hover** (and on keyboard focus) so the reader knows where clicking it goes. A sliver is still its link: clicking it navigates exactly as the full row did.

### Definitions

- **Inactive row:** an `li.rheo-contents-item` that is NOT in the JS `path` set (the ancestors of the deepest active row), whose own `span.rheo-contents-link` does not carry the `active` class, and that is not inside (and is not itself) an `li` whose fold entry has `manual === true`. Rows inside a manually opened chapter panel are also exempt.
- **Budget:** `window.innerHeight − scroller.getBoundingClientRect().top − bottom`, where `bottom` is `--rheo-stack-bottom` resolved to pixels. Resolve it with a hidden probe element whose `height` is set to `var(--rheo-stack-bottom)`, then read its `offsetHeight`. This matches the cap the CSS already uses: `max-height: calc(100vh - var(--rheo-panel-top) - var(--rheo-stack-bottom) - var(--rheo-stack-bar-space, 0px))` on `.rheo-stack-scroll`.
- **Fits:** `scroller.scrollHeight <= budget`.

## Where things are (pre-researched)

Run every anchor from `contents-panel/0.2.1/`. Line numbers are as of filing, so expect drift. If an anchor is gone, widen the search to the repo root. If it is still missing, STOP and report the miss. Don't guess.

DOM shape (built by `src/lib.typ`): `aside.rheo-stack` > `nav.rheo-stack-scroll` (the "scroller"), which holds per panel `header.rheo-panel-header[data-panel][data-state]` and `.rheo-panel-body`, each containing `ol` > `li.rheo-contents-item[data-level=N]` > `span.rheo-contents-link` > `a` > `span.rheo-contents-num` + `span.rheo-contents-label`. A row with children also has `button.rheo-contents-toggle` and `div.rheo-contents-kids`. Open rows carry `rheo-contents-open`; closed ones carry `rheo-contents-closed`.

| What | Anchor (run `rg -nF '<anchor>' src`) | Landmark | Line |
|---|---|---|---|
| `stack` argument defaults | `  strips: "bar",` (2 hits: 600 is `stack`, 970 is `contents`) | `#let stack(` / `#let contents(` | 583 / 956 |
| Argument docs for `stack` | `` // `strips` — how a compressed hat looks `` (1 hit) | comment block above `#let stack(` | 554 |
| Attribute emission | `if strips == "row" { attrs.insert("data-strips", "row") }` (1 hit) | `stack` body | 745 |
| `contents` forwarding to `stack` | `    strips: strips,` (1 hit) | `contents` body | 1106 |
| Row fold state | `const want = (li, f)` (1 hit); `const folds = new Map();` | "Folding" in `setup` | 534 / 517 |
| Fold application | `function applyFold(now)` (1 hit) | `setup` | 542 |
| Panel switch (strip/state per panel) | `function switchTo(cur, now)` (1 hit); `p.hat.classList.toggle("rheo-panel-strip", x.strip && p.manual !== true);` | `setup` | 454 / 468 |
| Active path built | `for (let li = deepest` (1 hit) | frame update | 722 |
| Frame loop decides to stop | `if (scrolled \|\| pending \|\| moved \|\| animating)` (1 hit); its `else` sets `running = false;` | `tick` | 818–821 |
| Resize hook | `window.addEventListener("resize"` (1 hit) | `setup` | 1001 |
| Breakpoint media query | `` window.matchMedia(`(max-width: ${aside.dataset.breakpoint})`) `` | tap-on-folded-hat block | 863 |
| Bar strip + hover label CSS | `.rheo-panel-strip:hover::after {` (1 hit, in `src/contents.css`) | panel strips | 697 |
| Row-strip CSS | `/* ---- Row strips` (1 hit) | `strips: "row"` section | 701 |
| `scroll: false` CSS | `.rheo-stack[data-scroll="false"] .rheo-stack-scroll {` (1 hit) | | 446 |
| Row fold CSS | `.rheo-contents-closed > .rheo-contents-link {` (1 hit) | Folding | 1110 |
| Readme changelog | `## Changes in 0.2.1` (1 hit, `readme.md`) | | 908 |
| Existing still-stack test | `# 16. A STACK THAT DOES NOT SCROLL` (1 hit, `demo/rheo/check.sh`) | section 16 | 989 |

The existing bar-strip hover label works like this. The hat carries `data-label`, and `.rheo-panel-strip::after { content: attr(data-label); display: none; position: absolute; … }` becomes `display: block` on hover, overlaying the page without changing the strip's height. Slivers MUST work the same way, so hovering a sliver never moves the rows below it.

## Steps

1. **`src/lib.typ`:** add a `fit: false` argument to `stack` and to `contents`, and forward it from `contents` to `stack` next to `strips: strips,`. Assert it is a bool, with a message in the style of the `scroll` assert (`"@rheo/contents-panel: \`fit\` must be true or false — got " + repr(fit)`). When it is true, emit `data-fit="true"` on the aside next to the `data-strips` line. Document it in the argument comment block in the same voice as `scroll` and `strips`, covering the level order, the unfold rule, the scroll fallback and the hover title. Keep the block's existing comment style.
2. **`src/contents.js`, labels:** in `setup`, once per stack with `data-fit="true"`, set `data-label` on every `span.rheo-contents-link`. Its value is the text of its `.rheo-contents-num` and `.rheo-contents-label`, joined by one space (just the label if there is no number).
3. **`src/contents.js`, the fit pass:** add `function fit()` inside `setup`, next to `applyFold`. It must:
   - do nothing but CLEAR (fit level 0, no slivers, no cap) when the aside lacks `data-fit="true"`, when the breakpoint media query matches (topbar mode), or when the aside has `rheo-stack-folded`;
   - add a class `rheo-stack-measuring` to the aside for the duration of the pass. In CSS this class sets `transition: none !important` on the aside and all its descendants, so each layout read sees the final size and not the start of an animation;
   - remove `data-fit-scroll` and the cap, then try fit levels 0, 1, 2, … up to `1 + (deepest data-level in the stack)`. Each try writes `aside.dataset.fitLevel = String(n)` and toggles `rheo-contents-sliver` on exactly the inactive rows (Definitions) whose `data-level` is < n. Then it reads `scroller.scrollHeight` and stops at the first n that fits;
   - if none fits, keep the deepest level, set `aside.dataset.fitScroll = "true"`, and set the CSS variable `--rheo-fit-budget` on the aside to `${budget}px`;
   - remove `rheo-stack-measuring` at the end, and return whether fit level, scroll state or any sliver class changed.
   Fit level 1 (the panel hats) is applied in CSS from `data-fit-level`, and the JS doesn't touch `rheo-panel-strip`. Hats the reader opened have no `rheo-panel-strip` class (see the line 468 anchor), so the CSS can't strip them.
4. **`src/contents.js`, when it runs:** call `fit()` (a) where the frame loop is about to stop, i.e. in the `else` branch that sets `running = false`, so it measures the settled state after fold animations and the 200ms delayed close (`CLOSE_DELAY`); (b) in the existing resize listener. If `fit()` reports a change from inside the frame loop, keep the loop running for one more tick instead of stopping, so sticky/follow code sees the new layout. Don't add a second resize listener, and don't add a `ResizeObserver`. rheo's morph (rehydrate) reverts classes and reruns setup, so the next settle refits. Nothing extra is needed for that.
5. **`src/contents.css`, near the Folding rules:**
   - `.rheo-stack-measuring, .rheo-stack-measuring * { transition: none !important; }`
   - a new variable `--rheo-contents-sliver-height` in the `:root` block next to `--rheo-panel-strip-height` (default `4px`);
   - `.rheo-contents-sliver > .rheo-contents-link`: exactly `--rheo-contents-sliver-height` tall, `position: relative`, overflow visible, background a muted grey (reuse the strip grey variable that `.rheo-panel-strip` uses), its children (number, label) and the row's `.rheo-contents-toggle` hidden, and `.rheo-contents-sliver > .rheo-contents-kids` hidden. The `a` must still cover the sliver so a click navigates;
   - the hover/focus title: `.rheo-contents-sliver > .rheo-contents-link::after { content: attr(data-label); display: none; position: absolute; … }`, modelled on `.rheo-panel-strip::after` (same font, colour, background, accent bottom rule and shadow, one line with an ellipsis), with `display: block` and `z-index: 3` under `:hover` and `:focus-within`. It overlays the rows and never changes the sliver's height;
   - fit level 1 for row strips: under `.rheo-stack[data-strips="row"][data-fit-level]:not([data-fit-level="0"])`, put back the bar-strip look. That means `--rheo-panel-strip-height` back to the `:root` value (6px), the row's title span hidden, and the `::after` hover label shown on hover, undoing the row-strip rules at the `/* ---- Row strips` section, including the lines that suppress `.rheo-panel-strip::after` in row mode;
   - the scroll fallback: `.rheo-stack[data-fit-scroll="true"] .rheo-stack-scroll { max-height: var(--rheo-fit-budget); overflow-y: auto; overscroll-behavior: contain; }`. It must come after, and match at least the specificity of, the `.rheo-stack[data-scroll="false"] .rheo-stack-scroll` rule, so it beats `scroll: false`.
6. **Demo page:** add `demo/rheo/content/fit.typ`, a copy of `demo/rheo/content/still.typ` (the `scroll: false`, `compress: 0` stack), plus `strips: "row"` and `fit: true` on its `#stack(`. Change its header comment to say what it demonstrates. Make it long enough that at a 1440×400 window it can't fit at fit level 1 but fits at some deeper level. Check this by measuring, and add entries if needed.
7. **Test:** add section 17 to `demo/rheo/check.sh`, after section 16 and in its exact shape (copy the page with `stack-test.js` injected, run `chromium` headless, parse the JSON report with python `chk`). Use `--window-size=1440,400`, open the copy with `?test=fit`, and add a `?test=fit` branch to `demo/rheo/stack-test.js` beside the existing `?test=fold` branch. The branch scrolls into a section of the second chapter, waits to settle, and reports:
   - `fitLevel` ≥ 2, and the scroller's `scrollHeight` ≤ the budget;
   - no `li` in the active path, and not the active row itself, has `rheo-contents-sliver`, while at least one other row has it;
   - a sliver's `getComputedStyle(link, "::after").content` contains its `data-label` text;
   - after programmatically clicking the fold arrow (`button.rheo-contents-toggle`) of a closed, non-slivered row (or a chapter hat's `button.rheo-panel-toggle` if none is left) and waiting to settle: none of that row's descendants is slivered.
   Then shrink the test with `--window-size=1440,250` in a second run, or open enough rows in the script, so that the stack can't fit. In that case `data-fit-scroll="true"` is set and the scroller's computed `overflow-y` is `auto`.
   If adding `fit.typ` breaks an existing assertion that counts the demo's pages, update that count and say so in your report.
8. **Readme:** add a `#### Fitting a short window` subsection near `#### Folding the stack`, describing the argument, the level order, the unfold-then-scroll rule and the hover title. Add a row to the `## Changes in 0.2.1` table: change "`stack(fit: true)` collapses inactive parts to slivers on a short window", what to do: "Nothing; opt in with `fit: true`".

## Non-goals

- Do NOT change behaviour for stacks without `fit: true`. Section 1–16 checks must pass unchanged.
- Do NOT animate the slivering itself, and don't expand a sliver's height on hover. The title is an overlay only.
- Do NOT sliver anything in topbar mode (below `data-breakpoint`) or when the stack is folded to its bar.
- Do NOT change `want()`, `CLOSE_DELAY`, or how rows open and close. Slivering is an extra class on top of folding, not a fold state.
- Do NOT auto-scroll the stack to the active row in the scroll fallback.
- Do NOT bump the version, create `0.2.2`, or touch `~/.cache/typst/packages`. It already symlinks `0.2.1` to this checkout.
- Do NOT edit the bower repository. Turning `fit` on in bower's docsite skin is a separate bird there.

## Verify

Run from `contents-panel/0.2.1/`:

1. `just build` succeeds (rebuilds `dist/lib.js` from `src/contents.js`).
2. `just check` exits 0, and its output shows section 17's checks passing, plus sections 1–16 unchanged.
3. `rg -n 'data-fit="true"' demo/rheo/build/html/fit.html` prints a hit, and `rg -c 'data-fit=' demo/rheo/build/html/still.html` prints nothing (still.html didn't opt in).
4. `rg -n 'fit' readme.md` shows the new subsection and the changelog row.