---
title: Dev setup
---

# Dev setup

EDGEfx follows the EDGE platform's shared setup: [REDnode's dev setup](https://edgemodders.github.io/REDnode/dev-setup.html) installs Git, Node and VS Code, and sets the per-repository Git identity. This page lists what EDGEfx adds. Whenever a tool is installed or the setup changes, update this page in the same change, with exact versions and commands.

| Tool | Version | Why |
|---|---|---|
| Node | 24 (24.11.1 tested) | Builds the extension, and runs `tools/probes/`, which load the TypeScript as it is |
| VS Code | 1.90 or later | Runs it |
| REDcode | 0.10.18 installed on the dev PC, not tried with EDGEfx yet | EDGEfx needs it (`extensionDependencies`): its REDbridge reads the game |
| REDbridge | 0.23.0 tested | `tools/probes/packed-check.mjs` reads your own copy of the game through it |
| Python | 3.13.9 tested | `tools/brand/badges.py` (the README badges) |
| Chrome or Edge | Any recent | `tools/brand/render.ps1` renders the banner, social image, Nexus picture and icon headless |

## Build

```powershell
git clone https://github.com/Edgemodders/EDGEfx.git
cd EDGEfx
npm install
npm run typecheck
npm run build       # bundles src/ to dist/extension.js
npm test            # unit tests (test/*.test.ts)
```

Press **F5** with the repository open in VS Code to run the extension in an Extension Development Host: **Run EDGEfx** in `.vscode/launch.json` builds first. The **Check** workflow typechecks, builds and tests every push to `main` that changes more than docs.

Files in `src/` import each other with their `.ts` ending, and use no TypeScript that has to be compiled away (`erasableSyntaxOnly`), so Node can run them as they are.

## Try the packaged extension

```powershell
npm run package
npm run smoke
```

Installs the `.vsix` into a VS Code of its own, with a scratch profile in `.vscode-test/smoke` (git-ignored), and uses it as a modder does: reads the game's effects, finds one, opens its page, plays it, clones it to the Desk, and takes the copy into a project and a Library of the test's own. The game's files are really read, through REDbridge and a stand-in REDcode (`tools/smoke/stub`); the running game is a stand-in too. It never starts the installed VS Code: it takes `EFX_CODE`, or the newest build in `.vscode-test/` here or in the EDGEdeck repo beside this one. `EFX_BRIDGE` and `EFX_GAME` name REDbridge.exe and the game folder where the defaults do not fit.

The MCP server has a smoke test of its own: `npm run build`, then `npm run smoke:mcp`. It runs `dist/mcp/edgefx-mcp.cjs` over stdio as an assistant does and calls every tool, with a Desk, Library and project of its own in `.vscode-test/mcp`. The game is not reached.

## Check against the game

```powershell
node tools/probes/packed-check.mjs "<REDbridge.exe>" "<Cyberpunk 2077 folder>"
```

Writes every emitter's render data again and compares it with what the game ships ([the packed format](packed-format.html)). It reads your own copy of the game and writes nothing. Run it after any change in `src/particles/`.

`tools/probes/check-all.mjs` takes the same two arguments: it runs **Check the Packed Copy** over every effect and particle file, and counts what it says.

`tools/probes/change-check.mjs` takes the same two arguments: it makes every change in plain terms to copies of every ninth effect, and counts how many still agree with their packed copy.

`tools/probes/clone-check.mjs` takes the same two arguments. It clones every effect of the game as **Clone to the Desk** does, in the system's temp folder, and compares each copy with the game's own (about a minute). Run it after a change in how an effect is copied, or with a new REDbridge.

## Package and release

```powershell
npm run package     # edgefx-<version>.vsix in the repo root (git-ignored)
npm run nexus-zip   # dist/EDGEfx-<version>-nexus.zip from that .vsix
```

`npm run package` makes the copy for EDGEkit (`tools/package-extension.mjs`): it writes the book in EDGEkit's side bar header (`viewContainer/title`, a proposed menu only EDGEkit offers) into `package.json`, packages, and puts the file back byte for byte. The entry is never in the source, since VS Code shows an error for it at every F5. EDGEkit's local builds run this script, and Open VSX gets this copy. The Release workflow packages the Marketplace's, GitHub's and Nexus's copy itself, without the entry. If a packaging run is killed midway, `package.json` can stay changed: look at `git status` before a commit.

Releases are made by the **Release** workflow on GitHub (Actions > Release > Run workflow), never from a terminal, and only after every hand test of the release has passed ([Tests](testing.html)). Before a release run:

1. Rename **Unreleased** in `CHANGELOG.md` to `## <version> (<date>)` and start a new empty one, with a short Nexus summary under the heading.
2. Update README.md's status line (`**Status: <version> released on <date>** ...`) and the `status` entry in `tools/brand/badges.py`, then `python -I tools/brand/badges.py docs/assets/brand/badges`, and the README's `<img alt>` for the badge.
3. For Nexus: the page must exist and be in `nexus/nexus.json` ([nexus/README.md](https://github.com/Edgemodders/EDGEfx/blob/main/nexus/README.md)). To run the Nexus commands on a PC, check out [EDGErepo](https://github.com/Edgemodders/EDGErepo) beside this repo; the release workflow clones it by itself.

The workflow needs the Edgemodders organisation secrets `VSCE_PAT` (Marketplace), `OVSX_PAT` (Open VSX) and `NEXUS_KEY` (Nexus). If they are limited to selected repositories, EDGEfx must be added to them. **Verify publish tokens** (Actions) checks the two store tokens without publishing.

## Brand

```powershell
.\tools\brand\render.ps1    # banner, social, nexus and icon PNGs, then the badges
```

The sources are `tools/brand/brand.html` (banner `?banner`, social `?social`, Nexus `?nexus`) and `tools/brand/icon.html`. After a render, upload `docs/assets/brand/social.png` in the repo's Settings > General > Social preview (by hand: GitHub has no API for it).

## Git identity

Set per repository, never globally, as on every EDGE repository:

```powershell
git config user.name CyberbuildsAI
git config user.email 340969962+CyberbuildsAI@users.noreply.github.com
git config credential.https://github.com.username CyberbuildsAI
```
