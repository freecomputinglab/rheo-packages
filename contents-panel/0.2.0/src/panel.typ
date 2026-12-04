// @rheo/contents-panel — the frame, on its own.
//
// The box `contents` draws is two objects, not one. There is a FRAME — a left
// rule with the content padded off it, a bottom rule closing it, and a hat
// hanging over the top of that rule with a name sitting on the end of it — and
// there is a LIST inside the frame that tracks the reader. Only the second has
// anything to do with contents.
//
// Every fiddly part of this package is in the first: the hat's lift, the corner
// it makes with the left rule, the negative margin pulling it back over that
// rule, the track offset that starts at the rule's tip rather than the header's
// left edge. A project wanting that frame around something else — an
// about-the-author note beside a homepage, say — had to restate all of it. So
// it is a function here, and `contents` is one caller of it:
//
//     #import "@rheo/contents-panel:0.2.0": frame, stack
//     #stack(frame(cap-text: "about the author")[
//       Lachlan Kermode writes here.
//     ])
//
// The frame carries NO script and no state of its own. `contents.js` places
// the stack it sits in, and tracks rows only in a panel that has
// `.rheo-contents-link`s, of which a bare frame has none.

// Class attribute from parts, dropping the absent ones. `frame`'s callers pass
// their own classes as `none` when they have none, and `none` in a class list
// would land in the html as the word "none".
#let _classes(..names) = names.pos().filter(n => n != none and n != "").join(" ")

// WHAT `frame` RETURNS IS A PANEL, NOT A BOX. A panel is a dictionary holding
// its two parts — the hat and the body — as functions of the panel's index in
// a stack, and it is drawn only when it is handed to `stack` (in `lib.typ`),
// which owns everything about where the panels sit. The two parts are built
// late, by the stack, because each carries the panel's `data-panel` index and
// the body is labelled by an id on the hat, and only the stack knows either.
//
// Why two parts and no wrapper: a stack pins each hat to an edge of its
// scroller with `position: sticky`, and a sticky element is clamped inside its
// PARENT. So a hat must be a direct child of the scroller, and a panel exists
// in the markup only as the `data-panel` index its hat and body share. See
// `docs/spikes/contents-stack/readme.md`.
//
//     #import "@rheo/contents-panel:0.2.0": frame, stack
//     #stack(frame(cap-text: "about the author")[Some prose.])
//
// The keys are `rheo-panel` (a marker `stack` checks), `hat` (`none`, or
// `(index, id) => content`), `body` (`(index, hat-id) => content`), `rookery`,
// and `paged`, what the panel is on a target that is not html.
//
// `cap-text` — the name on the hat, or `none` for no hat at all.
// `top` — draw the jump-to-top arrow at the right of the hat. A plain `<a
//   href="#">`, so it works with no script; `contents.js` upgrades it to a
//   smooth scroll.
// `aria-label` — the body's accessible name when it has no hat. A body with a
//   hat is named by it, through `aria-labelledby`.
// `rookery` — adopt `@rookery/core`'s `--idea-*` palette. A stack holding a
//   rookery panel carries `.rheo-panel-rookery`; see "Adopting the rookery's
//   theme" in `contents.css`.
// `aside-class` — the panel's own class, on BOTH its elements, since there is
//   no element wrapping the two to hang it on.
// `box-class` / `box-attrs` — extra classes and attributes on the body.
// `hat-class` — extra classes on the hat. `panel` uses it to mark the page's
//   own hat as the page-progress track.
//
// WHERE THE PANEL SITS IS NOT HERE. `side`, `offset-selector`,
// `align-selector`, the reserved column and `wrap` are all `stack`'s: two
// panels in one placed box cannot sit in two places.
#let frame(
  cap-text: none,
  top: false,
  aria-label: none,
  rookery: false,
  aside-class: none,
  box-class: none,
  hat-class: none,
  box-attrs: (:),
  body,
) = (
  rheo-panel: true,
  rookery: rookery,
  // PAGED AND EPUB TARGETS GET THE BODY ALONE. A hat and two rules are a
  // pinned box's furniture, and there is nothing to pin on a page.
  paged: body,
  hat: if cap-text == none { none } else {
    (index, id) => html.elem(
      "div",
      attrs: (
        class: _classes("rheo-panel-header", hat-class, aside-class),
        id: id,
        "data-panel": str(index),
      ),
      {
        html.elem("span", attrs: (class: "rheo-panel-title"), cap-text)
        if top {
          html.elem(
            "a",
            attrs: (
              class: "rheo-panel-top",
              href: "#",
              title: "Top",
              "aria-label": "Back to top",
            ),
            "\u{2191}",
          )
        }
      },
    )
  },
  body: (index, hat-id) => {
    let attrs = (class: _classes("rheo-panel-body", box-class, aside-class), "data-panel": str(index))
    if hat-id != none {
      attrs.insert("role", "group")
      attrs.insert("aria-labelledby", hat-id)
    } else if aria-label != none {
      attrs.insert("role", "group")
      attrs.insert("aria-label", aria-label)
    }
    html.elem("div", attrs: attrs + box-attrs, body)
  },
)
