// @rheo/contents-panel — scroll progress for the contents box.
//
// The MARKUP is not this script's to build. `src/lib.typ` emits the whole
// contents list at compile time, from `query(heading)`, with the hrefs and the
// matching anchor ids already in the page. So a reader with JS off still gets a
// working table of contents — every link is a real fragment link to a real
// anchor — and what this file adds on top is the part that cannot exist without
// a scroll position: which section is being read, and how far through it.
//
// Building the list here instead was the alternative and was not taken: it
// would have put the only copy of the contents behind JS, for a widget whose
// static half is useful on its own.

(function () {
  // The stack is a SIBLING of the article, not its wrapper — `lib.typ` cannot
  // put the document inside a container without breaking any template that
  // sets document metadata. So everything here is found from the stack, and
  // the section anchors are found by id from the document at large.
  //
  // ONE SETUP PER STACK, not per panel. A stack is the one placed box, and
  // everything about placement — the offset, the seat, the fade — is its;
  // each panel's rows are tracked inside its stack's setup.
  const STACK = ".rheo-stack";

  // Scroll fires far more often than a frame renders, and the work below reads
  // layout. Coalesce to one pass per frame.
  function coalesce(fn) {
    let queued = false;
    return () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        fn();
      });
    };
  }

  // TWO HALVES, AND EVERY STACK GETS THE FIRST. Where a stack sits — a pinned
  // box has to clear whatever covers the top of the viewport, and CSS cannot
  // measure that element — so `setTop` runs for any `.rheo-stack` carrying
  // the selectors to measure against, including a stack of bare frames with
  // no list in it. The rows, their fills and the page progress are the
  // lists', and only a panel of rows has those.
  //
  // `stack` stands where the 0.1.1 aside stood; the name `aside` is kept for
  // it below because it IS the `<aside>`.
  function setup(aside) {
    const scroller = aside.querySelector(".rheo-stack-scroll");
    if (!scroller) return;

    // ---- Adopting the rookery's theme -----------------------------------
    //
    // With `separator: idea`, `contents.css` maps `@rookery/core`'s `--idea-*`
    // palette onto this package's variables. Those properties are inline on
    // the `.idea-box` wrapping each idea, so where the stack is emitted INSIDE
    // one it simply inherits them and there is nothing to do.
    //
    // It is not always inside one. MEASURED: on a weeknote the aside's parent
    // is the week's own `.idea-box` and the mapping resolves to the rookery's
    // green, but on a rookery-MINTED page (`/ideas/<slug>`) the same aside is
    // a child of the page wrapper with no idea box above it, every `--idea-*`
    // lookup falls through to this package's default, and the panel came out
    // blue on a green site.
    //
    // CSS cannot inherit sideways, so the values are copied from an idea that
    // IS on the page — they are identical on all of them, being one theme —
    // onto the aside, where the existing CSS mapping picks them up. Copying
    // the variables rather than the resolved colours keeps the mapping in the
    // stylesheet, where it can be overridden.
    if (aside.classList.contains("rheo-panel-rookery")) {
      const donor = aside.closest("[data-rookery='box']") || document.querySelector("[data-rookery='box']");
      if (donor && donor !== aside) {
        const from = getComputedStyle(donor);
        for (const name of [
          "--idea-date-color",
          "--idea-border-color",
          "--idea-link-color",
          "--idea-fold-color",
          "--idea-label-font",
          "--idea-label-size",
          "--idea-rule-width",
          "--idea-pad",
        ]) {
          const v = from.getPropertyValue(name).trim();
          if (v) aside.style.setProperty(name, v);
        }

        // Two of the hat's metrics are copied RESOLVED rather than as tokens.
        // `--idea-pad` is `0.5em`, and an `em` resolves against the font size
        // of the element that USES it — the idea's box is set larger than this
        // panel, so passing the token through drew a hat 8.8px long against
        // the idea's 12.7px. Copying the computed pixels makes the two the
        // same length whatever either is set in.
        const donorPad = from.paddingLeft;
        if (donorPad && donorPad !== "0px") aside.style.setProperty("--rheo-panel-pad", donorPad);
        const tab = donor.querySelector("[data-rookery='tab']");
        if (tab) {
          const w = getComputedStyle(tab, "::before").width;
          if (w && w !== "auto") aside.style.setProperty("--rheo-panel-hat-width", w);
        }
      }
    }

    // How far down the viewport the header currently reaches. A project with
    // its own header passes its selector as `offset-selector:`; without one
    // nothing overlaps the top of the viewport and the offset is zero.
    //
    // THE HEADER'S BOTTOM EDGE, not its height, and it is recomputed every
    // frame. MEASURED on waterline's weeknotes: the header is `position:
    // sticky; top: 0` inside a `body` with 50px of padding, so at rest its
    // height is 57px but its bottom edge is at 107px — pinning the panel to
    // the height put it 38px INSIDE the header until the reader scrolled. The
    // bottom edge is the number that is correct at both ends: 107 at rest,
    // and 57 once the header has stuck, which is exactly the travel the panel
    // should follow.
    //
    // Clamped at zero so a header that is NOT sticky, and has scrolled away,
    // reads as covering nothing rather than as a negative offset.
    const offsetSelector = aside.dataset.offsetSelector || null;
    const offsetBottom = () => {
      const el = offsetSelector ? document.querySelector(offsetSelector) : null;
      return el ? Math.max(0, el.getBoundingClientRect().bottom) : 0;
    };

    // What the panel lines up with before the reader has scrolled — see
    // `align-selector:`. Its viewport position falls as the page scrolls, so
    // taking the LOWER of it and the header offset reproduces exactly what
    // `position: sticky` would do: level with that element at rest, then
    // pinned under the header once it has scrolled past.
    const alignSelector = aside.dataset.alignSelector || null;
    const alignTop = () => {
      const el = alignSelector ? document.querySelector(alignSelector) : null;
      if (!el) return null;
      // The target's MIDDLE, not its top. The panel's own hat is centred on
      // the box's top edge — which is what `top` positions — so aligning to
      // the target's top edge left the two hats out by half the target's
      // height. MEASURED against a weeknote: the idea's hat spans 131..150
      // and the panel's sat at 131, about 9px high. The middle is the line
      // the two hats read as sharing.
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    };

    // `--rheo-panel-top-gap` is a CSS length, and only CSS can resolve
    // `rem`/`em` reliably — so it is resolved by measuring a throwaway element
    // of that height, in the panel's own context, rather than by guessing at a
    // root font size. Cached, and recomputed on resize, since it cannot change
    // otherwise.
    let gapPx = null;
    const topGap = () => {
      if (gapPx !== null) return gapPx;
      const token = getComputedStyle(aside).getPropertyValue("--rheo-panel-top-gap").trim();
      if (!token) return (gapPx = 0);
      const probe = document.createElement("div");
      probe.style.cssText = `position:absolute;visibility:hidden;width:0;height:${token}`;
      aside.appendChild(probe);
      gapPx = probe.getBoundingClientRect().height || 0;
      probe.remove();
      return gapPx;
    };

    // THE PANEL, OR SOMETHING AROUND IT, IS WHAT IS PINNED. Usually the aside
    // itself is the `position: fixed` element and this walk stops at once. It
    // is not always: a project with TWO panels in one column cannot pin both —
    // there is one `--rheo-panel-top` for the page — so it pins the column and
    // stacks the panels inside it as ordinary blocks. MEASURED on waterline's
    // weeknotes index, which does exactly that: testing the aside's own
    // position read `static`, `setTop` returned, and the column fell back to
    // the stylesheet's pre-script guess for its offset.
    //
    // What the guard is really for is the NARROW layout, where the panel is in
    // the flow and `top` does nothing — and in that layout nothing above it is
    // fixed either, so asking about ancestors answers the same question
    // correctly in both cases.
    const pinned = () => {
      for (let el = aside; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).position === "fixed") return true;
      }
      return false;
    };

    // Whether the box has PINNED — its top at the offset it holds for the rest
    // of the page, not still travelling up with it — which is when the stylesheet
    // fades the page out beneath it, as the reference does. Without a header or
    // a target to measure, the box is pinned from the first pixel of scroll.
    //
    // ONLY FOR AN ASIDE THAT IS ITSELF THE FIXED ELEMENT. A `wrap:`ped aside, or
    // one dropped into the flow, is somebody else's to place, and a fade drawn
    // below it would paint over whatever that container puts there. `pinned()`
    // above also answers yes for an aside inside a fixed ancestor, so the test
    // is the aside's own position. `rheo-panel-pinned` is what gives the
    // stylesheet a fade to draw at all; `rheo-panel-stuck` is what shows it.
    const isFixed = () =>
      !aside.hasAttribute("data-rheo-panel-wrapped") && getComputedStyle(aside).position === "fixed";
    let fades = false;
    const setStuck = (on) => {
      aside.classList.toggle("rheo-panel-stuck", on && fades);
    };

    // Publish it for the stylesheet, ON THE STACK — not on `body`, where two
    // placed stacks on one page would fight over the one value. An inline
    // style, so it beats any rule.
    function setTop() {
      fades = isFixed();
      aside.classList.toggle("rheo-panel-pinned", fades);
      if (!pinned()) return setStuck(false);
      if (!offsetSelector && !alignSelector) return setStuck(window.scrollY > 0);
      // Both offsets below are MEASURED from the live layout rather than
      // modelled, against the stack's FIRST hat, so they stay right whatever
      // the hat is sized or styled as.
      const asideTop = aside.getBoundingClientRect().top;
      const header = scroller.querySelector(".rheo-panel-header");
      const title = scroller.querySelector(".rheo-panel-title");
      // How far the hat overhangs the top of the box.
      const overhang = header ? asideTop - header.getBoundingClientRect().top : 0;
      // Where the title's middle sits relative to that same edge.
      const titleRect = title ? title.getBoundingClientRect() : null;
      const titleMid = titleRect ? titleRect.top + titleRect.height / 2 - asideTop : 0;

      // Pinned: the HAT clears the header, not the box's edge, and clears it
      // by `--rheo-panel-top-gap` rather than sitting flush against it.
      const pinnedAt = offsetBottom() + overhang + topGap();
      let v = pinnedAt;
      const a = alignTop();
      // At rest: the title's middle sits on the target's middle.
      if (a !== null) v = Math.max(v, a - titleMid);
      aside.style.setProperty("--rheo-panel-top", v + "px");
      setStuck(v <= pinnedAt + 0.5);
    }

    // ---- Seating the box beside its column ------------------------------
    //
    // `reserve:` pads an element on the panel's side, and that padding is the
    // box's room. The box is `fixed`, so CSS alone can only anchor it to the
    // viewport's edge — a wide dead gutter away from a centred column. Here the
    // reserved element's CONTENT edge on the panel's side is measured and the
    // box is put one `--rheo-panel-gap` beyond it (mirrored for `side: left`),
    // so it ends flush with the element's outer edge and, where that element
    // centres itself, text and box read as one centred group.
    //
    // The result goes in `--rheo-panel-x`, which `.rheo-panel-seated` reads.
    // Before this runs, with no `reserve:`, and wherever the aside is not
    // `position: fixed` (a phone, a window, a `wrap:`), none of that is set and
    // the stylesheet's viewport-edge rule stands.
    const reserveSelector = aside.dataset.reserveSelector || null;
    const onLeft = aside.classList.contains("rheo-panel-side-left");

    // A CSS length as pixels, resolved in the panel's own context. Uncached:
    // it is read on resize only.
    const lengthPx = (token) => {
      const probe = document.createElement("div");
      probe.style.cssText = `position:absolute;visibility:hidden;height:0;width:${token}`;
      aside.appendChild(probe);
      const w = probe.getBoundingClientRect().width || 0;
      probe.remove();
      return w;
    };

    function seat() {
      aside.classList.remove("rheo-panel-seated");
      aside.style.removeProperty("--rheo-panel-x");
      const el = reserveSelector ? document.querySelector(reserveSelector) : null;
      const placed = getComputedStyle(aside);
      if (!el || !isFixed()) return;

      // A project that sets the edge offset itself keeps it: seating sets the
      // OTHER edge (`left` for a right-hand box), which would silently beat a
      // rule that sets only `right`. The stylesheet's own offset is what the
      // computed one equals when nothing overrides it.
      const edge = lengthPx(onLeft ? "var(--rheo-panel-left)" : "var(--rheo-panel-right)");
      if (Math.abs(parseFloat(onLeft ? placed.left : placed.right) - edge) > 0.5) return;

      const r = el.getBoundingClientRect();
      const c = getComputedStyle(el);
      const gap = lengthPx("var(--rheo-panel-gap)");
      const width = aside.getBoundingClientRect().width;
      const x = onLeft
        ? Math.max(r.left + parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft) - gap - width, edge)
        : Math.min(
            r.right - parseFloat(c.borderRightWidth) - parseFloat(c.paddingRight) + gap,
            document.documentElement.clientWidth - edge - width,
          );
      aside.style.setProperty("--rheo-panel-x", x + "px");
      aside.classList.add("rheo-panel-seated");
    }

    // ---- The panels' rows ------------------------------------------------
    //
    // Each panel's rows are tracked on their own: which of ITS sections is
    // being read, and how far through it. A panel is its body's `data-panel`
    // index — the markup is flat, so there is no element per panel to search
    // inside, and the rows sit in the body. Only rows whose target is on THIS
    // page take part, so a panel of another page's sections, whose links all
    // lead elsewhere, has nothing to track and is left as markup.
    const panels = [];
    for (const body of aside.querySelectorAll(".rheo-panel-body")) {
      const sections = [];
      // The row is the `.rheo-contents-link` span around the `<a>`: state and
      // progress live on it, and the `.rheo-contents-item` holds the nesting.
      // A link whose anchor is missing is dropped rather than left to throw on
      // every scroll event.
      for (const anchor of body.querySelectorAll(".rheo-contents-link > a")) {
        const href = anchor.getAttribute("href") || "";
        const el = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
        if (el) {
          const item = anchor.closest(".rheo-contents-item");
          sections.push({
            anchor,
            link: anchor.parentElement,
            item,
            el,
            level: parseInt(item && item.dataset.level, 10) || 1,
          });
        }
      }
      if (sections.length > 0) panels.push(sections);
    }
    const tracked = panels.flat();

    // The jump-to-top arrow works with no script; this only smooths it.
    for (const toTop of aside.querySelectorAll(".rheo-panel-top")) {
      toTop.addEventListener("click", (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // ---- A STACK OF BARE FRAMES STOPS HERE ------------------------------
    //
    // Nothing to track, so what is left is placement: seating the stack beside
    // its column, and `setTop` on scroll — a stack aligned to something in the
    // flow has to rise with it, and a pinned one fades the page beneath it.
    if (tracked.length === 0) {
      const onScrollTop = coalesce(setTop);
      window.addEventListener("scroll", onScrollTop, { passive: true });
      window.addEventListener("resize", () => {
        gapPx = null;
        seat();
        onScrollTop();
      });
      seat();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(seat);
      setTop();
      return;
    }

    // A heading a consuming package hides with CSS (`display: none`) gets no
    // row: `getClientRects()` is empty for an element with no layout boxes,
    // which is true of a hidden ancestor too, so this needs no class list of
    // its own to check against. Re-run on resize, since a media query can
    // change what is rendered.
    const rendered = (el) => el !== null && el.getClientRects().length > 0;
    function updateVisibility() {
      for (const section of tracked) {
        section.item.hidden = !rendered(section.el);
      }
    }
    updateVisibility();

    function update() {
      // The header moves as the page scrolls until it sticks, so the stack's
      // offset is re-published here rather than only at load.
      setTop();

      const scrollY = window.scrollY;
      const head = offsetBottom();
      const docHeight = document.documentElement.scrollHeight;
      const top = (el) => el.getBoundingClientRect().top + scrollY - head;

      // The reading position: the point a heading must pass to count as the
      // section being read. At the foot of the page nothing further can scroll,
      // so read the last section as still in progress rather than leaving it
      // stuck part-filled.
      // `top()` has already subtracted the header, so the reading position
      // must not subtract it again — adding it here once double-counted it and
      // pushed the trigger line a header's height too far down the page.
      const atBottom = scrollY + window.innerHeight >= docHeight - 5;
      const pos = atBottom ? docHeight - 1 : scrollY + 50;

      // The page's own progress: how far the reader is through the whole
      // document, which no single section's fill reports. Set on the stack and
      // inherited; only the page's own hat (`.rheo-contents-hat`) draws it.
      const scrollable = docHeight - window.innerHeight;
      const pageProgress = scrollable > 0 ? Math.min(Math.max(scrollY / scrollable, 0), 1) : 1;
      aside.style.setProperty("--rheo-contents-page-progress", pageProgress * 100 + "%");

      let activeLink = null;
      for (const sections of panels) {
        // A hidden row is not a section: it takes no part in the active-row or
        // progress tracking below, so a heading a consuming package hid does
        // not pin the reading position or count as passed.
        const visible = sections.filter((section) => !section.item.hidden);

        visible.forEach((section, i) => {
          // A section runs until the next heading at the same depth or
          // shallower. That is what keeps a top-level heading active, and
          // still filling, while its own subsections scroll past.
          let end = docHeight;
          for (let j = i + 1; j < visible.length; j++) {
            if (visible[j].level <= section.level) {
              end = top(visible[j].el);
              break;
            }
          }
          const start = top(section.el);
          const span = Math.max(end - start, 1);
          const progress = Math.min(Math.max((pos - start) / span, 0), 1);
          const active = pos >= start && pos < end;

          section.link.classList.toggle("passed", pos >= end);
          section.link.classList.toggle("active", active);
          section.link.style.setProperty("--rheo-contents-progress", progress * 100 + "%");
          if (active) activeLink = section.link;
        });
      }

      // A stack taller than its budget scrolls inside itself, so keep the
      // active row in view — without moving the page, which is what
      // `scrollIntoView` would do.
      if (activeLink && scroller.scrollHeight > scroller.clientHeight) {
        const r = activeLink.getBoundingClientRect();
        const s = scroller.getBoundingClientRect();
        scroller.scrollTo({
          top: scroller.scrollTop + (r.top - s.top) - scroller.clientHeight / 2 + r.height / 2,
          behavior: "smooth",
        });
      }
    }

    function scrollTo(el) {
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - offsetBottom() - 20,
        behavior: "smooth",
      });
    }

    for (const { anchor: link, el } of tracked) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        scrollTo(el);
        // The fragment still belongs in the url — the smooth scroll is a
        // presentation detail and should not cost the reader a shareable link
        // to the section they are on.
        history.replaceState(null, "", link.getAttribute("href"));
      });
    }

    const onScroll = coalesce(update);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      updateVisibility();
      gapPx = null;
      seat();
      setTop();
      onScroll();
    });
    seat();
    // Web fonts change the reserved element's width as they load.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(seat);
    setTop();
    update();
  }

  const start = () => document.querySelectorAll(STACK).forEach(setup);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
