---
id: rheo-packages-read-the-spine-from-rheo-s-spine-store-5a551166
short-id: '5'
title: Read the spine from rheo's spine store when present
priority: 3
labels:
- spine-store
deps: []
closed: false
---
Makes every `@rheo` package that reads the spine off `sys.inputs` read it from rheo's spine store (`sys.inputs.rheo-spine`, a value with `.get("spine")` and `.get("spine-flat")`) when that store is present, and fall back to today's `sys.inputs.rheo-context` when it is not. A package edited this way works on the current rheo and on the rheo that moves the spine off `rheo-context`, so this must land and be released before that rheo does.

Touches: sitemap/0.1.0/src/core.typ, sidebar/0.1.1/src/lib.typ, blogfeed/0.1.0/src/lib.typ, blogfeed/0.1.1/src/lib.typ, feeds/0.1.0/src/lib.typ, feeds/0.1.1/src/lib.typ

**Repository: `/home/lox/code/_fcl/rheo-packages`.** Label `spine-store`.

## Why (decided 2026-11-16)

A rheo spike (`/home/lox/code/_fcl/rheo/docs/spikes/spine-off-library.md`) measured that putting `spine`/`spine-flat` behind a constant-hash store, instead of on `sys.inputs.rheo-context` (which Typst hashes into its whole library), cuts a page add under `rheo watch` on a 2,395-page site from 39.6 s to 13.5 s of typst-compile. The operator approved the contract change. rheo will expose `sys.inputs.rheo-spine` (an opaque value; `get(key)` with keys `"spine"` and `"spine-flat"` returns exactly what `rheo-context.spine`/`.spine-flat` hold today) and, in a later release, drop both fields from `sys.inputs.rheo-context`. `target`, `ext` and `rheo-version` stay on `rheo-context`. A page's own `rheo-context()` keeps carrying `spine`/`spine-flat`, so readers taking `ctx: rheo-context()` (e.g. `@rheo/sitemap`'s views) need no change.

## Readers (re-run: `rg -n 'spine-flat|\.spine\b|"spine"|rheo-context' --glob '*.typ' -g '!**/dist/**' .`)

- `sitemap/0.1.0/src/core.typ:5` `context-of()`.
- `sidebar/0.1.1/src/lib.typ:28` `_rheo-ctx()` (read at :101 for `spine`).
- `blogfeed/0.1.0/src/lib.typ:32` and `blogfeed/0.1.1/src/lib.typ:32`: a local `#let rheo-context() = sys.inputs.at("rheo-context", …)` read for `.spine-flat` at :37.
- `feeds/0.1.0/src/lib.typ:582` and `feeds/0.1.1/src/lib.typ:582` `_rheo-ctx()`.
- NOT affected: `feeds/0.1.1`'s `_too-old-ctx`/`_rheo-too-old` (~lines 652–661) key on `rheo-version`, which stays on `rheo-context`. Leave them alone.

## Design

At each reader, merge the store's two keys over the context dict when the store is present. The spike prototyped exactly this for two of them:

```diff
@@ -579,7 +579,11 @@
 // than erroring — see `test/units.typ`. Do NOT add a package-level `#let
 // rheo-context = ...` fallback binding: this package's CLAUDE.md records,
 // with measurements, that any such binding clobbers rheo's real injection.
-#let _rheo-ctx() = sys.inputs.at("rheo-context", default: (spine-flat: ()))
+#let _rheo-ctx() = {
+  let c = sys.inputs.at("rheo-context", default: (spine-flat: ()))
+  let s = sys.inputs.at("rheo-spine", default: none)
+  if s == none { c } else { (..c, spine: s.get("spine"), spine-flat: s.get("spine-flat")) }
+}
 
 // ---- the rheo floor -------------------------------------------------------
 //
@@ -2,7 +2,11 @@
 // Read from `sys.inputs` rather than taken as a `ctx:` parameter, because it is
 // spine-wide data rather than anything about the calling file — the same
 // feature-detect pattern `@rheo/blogfeed` and `@rheo/sidebar` use.
-#let context-of() = sys.inputs.at("rheo-context", default: (spine: (), spine-flat: ()))
+#let context-of() = {
+  let c = sys.inputs.at("rheo-context", default: (spine: (), spine-flat: ()))
+  let s = sys.inputs.at("rheo-spine", default: none)
+  if s == none { c } else { (..c, spine: s.get("spine"), spine-flat: s.get("spine-flat")) }
+}
 
 // The spine tree, or an empty one where there is no rheo.
 #let spine() = context-of().at("spine", default: ())
```

Apply the same shape to the other four. Keep each package's existing no-rheo default (an empty spine) unchanged. Comments state the present (why two sources: the store when rheo provides one, `rheo-context` for older rheo), per this repo's comment style. Edit in place at the existing version directories; whether and how to cut releases is the operator's call, not this bird's.

## Steps

1. Patch the six readers.
2. Add one unit case per package that has a `test/units.typ` (feeds 0.1.1 has one): with no `rheo-spine` in `sys.inputs`, the helper returns the `rheo-context` spine exactly as before. The store branch cannot be exercised before rheo ships the store; say so in the report.

## VERIFY

1. Each touched package builds (`just build` in its version dir, where it has a Justfile) and its existing tests/demo compile as before (`just test` where present; otherwise `rheo compile demo/rheo` or the package's documented check).
2. `rg -n 'sys.inputs.at\("rheo-context"' --glob '*.typ' -g '!**/dist/**' .` — every hit that reads `spine`/`spine-flat` sits next to a `rheo-spine` read.