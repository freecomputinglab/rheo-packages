---
id: rheo-packages-check-contents-panel-in-ci-031624b5
short-id: '03'
title: Check contents-panel in CI
created-at: 2026-12-04T14:27:19+01:00
priority: 2
labels:
- feat-contents-panel-stack
deps:
- blocked-by:rheo-packages-cut-contents-panel-0-2-0-cbaf2b70
closed: true
closed-at: 2026-12-04T14:40:36+01:00
---
Touches: .github/workflows/check.yml

## Goal

Run `@rheo/contents-panel` 0.2.0's checks in CI. Today `.github/workflows/check.yml` runs only `check-versions`, `feeds` and `sidebar`, so contents-panel's demo, static assertions and headless-Chromium checks run only on a developer's machine.

## Background (shared by the contents-panel 0.2.0 birds)

All paths are relative to the repo root `/home/lox/code/_fcl/rheo-packages`. Read its `CLAUDE.md` first.

`@rheo/contents-panel` draws a contents box beside a web page (rheo's HTML output, written in Typst plus one JS module and one stylesheet). In 0.1.1 one call, `#show: contents.with(..)`, queries the page's own headings (or rookery `idea`s), emits an anchor before each, and draws ONE fixed `<aside class="rheo-panel-aside">` holding a flat list of `<a class="rheo-contents-link">` rows. The row for the section being read fills with scroll progress; passed rows stay marked.

0.2.0 is a version with breaking changes, built so that a site can show a VERTICAL STACK OF PANELS, one per page of a book, in one box beside the text: the current page's panel open and tracking reading, earlier pages marked read, later pages faint, all folded to their titles ("hats"). bower's HTML book (a separate repo) will replace its top chapter bar with such a stack, and the abstractions must stay generic enough for waterline's two sites, ohrg.org and weeknotes.ohrg.org. Those sites call `contents.with(reserve: none, breakpoint: none, offset-selector: ".site-header", align-selector: "[data-rookery='tab']", wrap: gutter.with(sticky: true))` (weeknotes adds `separator: idea`), and build a two-panel column of `frame(..)` prose panels on their index pages. They stay on 0.1.1 until they choose to migrate, so 0.2.0 may rename things, but every capability they use must still exist: `wrap:`, `separator: idea` and heading modes, `offset-selector`/`align-selector`, `breakpoint: none`, `reserve: none`, `frame` for a panel with no list, and the panel going static with its hat hidden inside `[data-rookery="window"]` and `.rookery-search-preview`.

The design was prototyped in `docs/spikes/contents-stack/` (`stack.html` plus `readme.md`, which records what was measured). Read the readme before any behaviour work; the facts that matter are restated in each bird.

The work is cut into five birds, in order: (1) cut the 0.2.0 directory; (2) panels from supplied entries, rendered as a tree; (3) a stack that places one or more panels; (4) panel states, folding and the stack's scroll; (5) contents-panel in CI. Each later bird assumes the earlier ones landed.

`just check` inside `contents-panel/0.2.0/` builds `dist/` (pnpm, vite), compiles `demo/rheo` with rheo, and runs `demo/rheo/check.sh`, which asserts on the built HTML and drives headless `chromium` (on PATH here) for runtime checks. The demo resolves the package from THIS checkout through `[packages.rheo] path = "../../../.."` in `demo/rheo/rheo.toml`, so it sees a flight's edits. Never touch `~/.cache/typst/packages`, which is machine-wide.

## Facts

- The job already installs pnpm, Node 22, `just`, Typst 0.15.1 and rheo 0.6.4. It also symlinks the `@rheo` namespace into the package cache. contents-panel's demo does not need that link: it resolves the package through `[packages.rheo] path = "../../../.."`.
- `contents-panel/0.2.0/demo/rheo/check.sh` runs its runtime checks only if `command -v chromium` succeeds (anchor: `rg -n 'command -v chromium' contents-panel/0.2.0/demo/rheo/check.sh`). Otherwise it records a failure note, so on a runner without a `chromium` command the check FAILS rather than skips.
- GitHub's `ubuntu-latest` image ships Google Chrome as `google-chrome`, not as `chromium`.

## Steps

1. In `.github/workflows/check.yml`, after the step named `sidebar builds and its rheo demo asserts` (anchor: `rg -n 'sidebar builds and its rheo demo asserts' .github/workflows/check.yml`, one hit), add a step that makes a `chromium` command available. Use the image's Chrome, e.g. `sudo ln -sf "$(command -v google-chrome)" /usr/local/bin/chromium && chromium --version`. Put a comment above it in the file's existing style, saying why: `check.sh` calls `chromium` by name and fails without it.
2. Add a step `contents-panel builds and its rheo demo asserts` running `cd contents-panel/0.2.0 && just check`, with a short comment on what it covers: the static HTML assertions plus the headless-Chromium runtime checks.
3. Only 0.2.0. 0.1.1 and 0.1.0 are released and frozen.

## Non-goals

- No change to `check.sh`, to the package, or to `publish-packages.yml`.
- Do not pin a different rheo or Typst.

## Verify

1. The workflow file parses: `nix run nixpkgs#yq-go -- e '.jobs.check.steps[].name' .github/workflows/check.yml` exits 0 and lists both new step names.
2. Run the new steps' commands locally from the repo root: `cd contents-panel/0.2.0 && just check` exits 0. Locally `chromium` is already on PATH.

## Follow-up for the human, after landing

Push and watch the Check run on GitHub. Pushing a change to `.github/workflows/` over HTTPS needs a token with the `workflow` scope (`gh auth refresh -h github.com -s workflow`).