// A runtime self-test for the stack on `book-2.html`, injected by `check.sh`
// as the FIRST script in `<head>` of a copy of that page, so it runs before
// `contents.js`. It scrolls the page in steps and writes what the stack did
// into `<pre id="REPORT">` as JSON, which `check.sh` reads back through
// `chromium --dump-dom` and asserts on.
//
// Two things about headless Chromium under `--virtual-time-budget` shape this
// (measured in `docs/spikes/contents-stack/`): it runs only one animation
// frame, so `requestAnimationFrame` is shimmed with a 16ms timer here, before
// the package's loop asks for one; and it fires no `scroll` event for a
// `scrollTo`, so each step dispatches one by hand to wake the loop, which
// then polls `scrollY` itself, as it does in a real browser.
(function () {
  const realFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => {
    realFrame(() => {});
    return setTimeout(() => cb(performance.now()), 16);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function run() {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    await sleep(400);
    const scroller = document.querySelector(".rheo-stack .rheo-stack-scroll");
    const current = scroller.querySelector('.rheo-panel-body[data-state="current"]');
    const hats = [...scroller.querySelectorAll(":scope > .rheo-panel-header")];
    const focal = () => scroller.clientHeight * 0.33;
    const offOf = (el) => el.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const itemId = (li) => li.dataset.id;
    const activeRow = () => {
      const rows = current.querySelectorAll(".rheo-contents-link.active");
      return rows.length ? rows[rows.length - 1] : null;
    };
    const ancestors = (li) => {
      const out = [];
      for (let p = li.parentElement.closest(".rheo-contents-item"); p; p = p.parentElement.closest(".rheo-contents-item")) {
        out.push(p);
      }
      return out;
    };

    function snap(y) {
      const row = activeRow();
      const sr = scroller.getBoundingClientRect();
      const inner = sr.top + scroller.clientTop;
      const innerBottom = inner + scroller.clientHeight;
      return {
        y,
        active: row ? itemId(row.closest(".rheo-contents-item")) : null,
        open: [...current.querySelectorAll(".rheo-contents-item.rheo-contents-open")].map(itemId),
        off: row ? +offOf(row).toFixed(1) : null,
        focal: +focal().toFixed(1),
        scrollTop: +scroller.scrollTop.toFixed(1),
        // What the fold classes actually did to the layout: the tallest closed
        // child list, and the shortest open one, in the page's own panel.
        closedMax: Math.max(0, ...[...current.querySelectorAll(".rheo-contents-closed > .rheo-contents-kids")].map((k) => k.getBoundingClientRect().height)),
        openMin: Math.min(...[...current.querySelectorAll(".rheo-contents-open > .rheo-contents-kids")].map((k) => k.getBoundingClientRect().height)),
        closedVisible: [...current.querySelectorAll(".rheo-contents-closed > .rheo-contents-kids")].filter((k) => getComputedStyle(k).visibility !== "hidden").length,
        hats: hats.map((h) => {
          const r = h.getBoundingClientRect();
          const cs = getComputedStyle(h);
          return {
            label: h.dataset.label,
            state: h.dataset.state || null,
            strip: h.classList.contains("rheo-panel-strip"),
            top: +(r.top - inner).toFixed(1),
            bottom: +(innerBottom - r.bottom).toFixed(1),
            cssTop: parseFloat(cs.top),
            cssBottom: parseFloat(cs.bottom),
            height: +r.height.toFixed(1),
          };
        }),
      };
    }

    // A transition the browser has not yet STARTED stays pending under
    // virtual time until something makes Chromium commit a frame, which
    // nothing here reliably does: MEASURED, the last open or close of a run
    // sat at `startTime: null` for twenty seconds. A started one runs to the
    // end. So after each step any transition still pending is started by
    // hand, and the page is told it scrolled, waking the package's loop to
    // compensate as it would in a real browser.
    let stalled = 0;
    async function go(y) {
      window.scrollTo(0, y);
      window.dispatchEvent(new Event("scroll"));
      await sleep(800);
      const pending = scroller.getAnimations({ subtree: true }).filter((a) => a.startTime === null);
      if (pending.length) {
        stalled += pending.length;
        for (const a of pending) a.startTime = document.timeline.currentTime;
        window.dispatchEvent(new Event("scroll"));
        await sleep(800);
      }
    }

    const report = {
      interpolateSize: CSS.supports("interpolate-size", "allow-keywords"),
      stripHeight: parseFloat(getComputedStyle(scroller).getPropertyValue("--rheo-panel-strip-height")),
      scrollerHeight: scroller.clientHeight,
      scrollHeight: scroller.scrollHeight,
      steps: [],
    };

    // The page, top to bottom.
    const max = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y <= max; y += 700) {
      await go(y);
      report.steps.push(snap(y));
    }

    // Then onto a depth-3 heading, arriving from a different section, so the
    // path that was open has to close.
    const deep = [...current.querySelectorAll('.rheo-contents-item[data-level="3"]')];
    const target = deep[Math.floor(deep.length / 2)];
    const elOf = (li) => document.getElementById(li.dataset.id);
    await go(elOf(deep[0]).getBoundingClientRect().top + scrollY - 20);
    await go(elOf(target).getBoundingClientRect().top + scrollY - 20);
    report.target = itemId(target);
    report.ancestors = ancestors(target).map(itemId);
    report.levels = Object.fromEntries(
      [...current.querySelectorAll(".rheo-contents-item")].map((li) => [itemId(li), +li.dataset.level]),
    );
    report.final = snap("target");
    report.stalled = stalled;

    const pre = document.createElement("pre");
    pre.id = "REPORT";
    pre.textContent = JSON.stringify(report);
    document.body.appendChild(pre);
  }

  window.addEventListener("load", () =>
    run().catch((e) => {
      const pre = document.createElement("pre");
      pre.id = "REPORT";
      pre.textContent = JSON.stringify({ error: String(e && e.stack) });
      document.body.appendChild(pre);
    }),
  );
})();
