---
id: rheo-packages-pnpm-in-devshells-7d44e652
short-id: 7d
title: pnpm in devshells
created-at: 2026-12-08T20:14:35+01:00
priority: 3
labels:
- fix-pnpm-devshell
deps: []
closed: true
closed-at: 2026-12-08T20:15:35+01:00
---
Touches: flake.nix, blogfeed/0.1.0/flake.nix, blogfeed/0.1.1/flake.nix, contents-panel/0.1.0/flake.nix, contents-panel/0.1.1/flake.nix, contents-panel/0.2.0/flake.nix, contents-panel/0.2.1/flake.nix, justify/0.1.0/flake.nix, justify/0.1.1/flake.nix, justify/0.1.2/flake.nix, sidebar/0.1.0/flake.nix, sidebar/0.1.1/flake.nix, sitemap/0.1.0/flake.nix, slides/0.1.0/flake.nix, slides/0.1.1/flake.nix, tooltip/0.1.0/flake.nix, CLAUDE.md

All paths are relative to the rheo-packages repository root (`/home/lox/code/_fcl/rheo-packages`, or the flight path you were given).

## Goal

`just build` works in every package's devShell on NixOS.

Today it fails at `pnpm install`:

```
Could not start dynamically linked executable: /home/lox/.local/share/pnpm/package-manager-store/v11/links/@pnpm/exe/10.21.0/…/pnpm
NixOS cannot run dynamically linked executables intended for generic linux environments out of the box.
```

The cause (pre-researched): every package's `package.json` pins `"packageManager": "pnpm@10.21.0"`, and the devShells ship nixpkgs' `pnpm`, which is now 12.9.0. By default pnpm "manages package manager versions": it sees the pin, downloads a generic-linux pnpm 10.21.0 binary, and execs it, and NixOS can't run that binary. Pinning nixpkgs' `pnpm_10` doesn't help either: it is 10.34.7, not 10.21.0, so it would switch too.

**The operator chose the fix:** set the environment variable `npm_config_manage_package_manager_versions` to `"false"` in every devShell, so pnpm runs as the devShell's own version and ignores the pin. It's verified to work: `npm_config_manage_package_manager_versions=false just build` in `contents-panel/0.2.1` installs and builds cleanly.

## Where things are

There are 16 flakes: the root `flake.nix`, plus one in each package version directory. List them with:

```
ls flake.nix */*/flake.nix
```

That prints 16 paths: the root plus 15 package flakes. `rehydrate/0.1.0` has a `package.json` but no flake, and is out of scope.

Every flake builds its shell with `devShells.default = pkgs.mkShell {`, and its `buildInputs` list includes a line reading `pnpm` (anchor: `rg -n '^\s+pnpm$' flake.nix */*/flake.nix`, one hit per file). In `mkShell`, any attribute that isn't one of its own arguments becomes an environment variable of the shell. That is the mechanism this bird uses.

The repo's `CLAUDE.md` describes builds under `## Build` (anchor: `rg -n '^## Build' CLAUDE.md`, 1 hit, line 23).

## Steps

1. In each of the 16 flakes, inside `pkgs.mkShell { … }` and just after the closing `];` of `buildInputs`, add:

   ```nix
          # package.json pins `packageManager: pnpm@10.21.0`; without this pnpm
          # downloads that exact generic-linux binary, which NixOS cannot run.
          npm_config_manage_package_manager_versions = "false";
   ```

   Match the file's own indentation. Change nothing else in the flakes. Don't touch any `flake.lock`, and don't create one where none exists. Six package flakes have no lock.
2. In `CLAUDE.md`, under `## Build`, add one bullet in the section's style. It should say that every devShell sets `npm_config_manage_package_manager_versions=false`, because `package.json`'s `packageManager` pin would otherwise make pnpm fetch a generic-linux binary that NixOS can't run. It should also say that outside a devShell, `just build` needs that variable set by hand.

## Non-goals

- Do NOT edit any `package.json` or `pnpm-lock.yaml`. The `packageManager` pin stays.
- Do NOT switch `pnpm` to `pnpm_10` or any other attribute.
- Do NOT add a `.npmrc`, change Justfiles, or touch anything outside this repo (no `~/.npmrc`, no `/etc/nixos`).
- Do NOT run `nix flake update` or let any command write a `flake.lock`. Pass `--no-write-lock-file` to every `nix develop`.

## Verify

From the repo root (the flight path):

1. `rg -c 'npm_config_manage_package_manager_versions = "false";' flake.nix */*/flake.nix` prints 16 files, each with `1`.
2. `nix develop path:./contents-panel/0.2.1 --no-write-lock-file -c sh -c 'echo $npm_config_manage_package_manager_versions'` prints `false`.
3. `nix develop path:. --no-write-lock-file -c sh -c 'echo $npm_config_manage_package_manager_versions'` prints `false`.
4. `cd contents-panel/0.2.1 && env -u npm_config_manage_package_manager_versions nix develop path:. --no-write-lock-file -c just build` exits 0 and prints vite's `built in` line, so the devShell alone is enough.
5. Afterwards, `ls contents-panel/0.2.1/flake.lock` reports no such file (no lock was written).