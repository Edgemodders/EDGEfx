<p align="center">
  <img src="docs/assets/brand/banner.png" alt="EDGEfx: the EDGE platform's effects editor for Cyberpunk 2077. Change the game's sparks, smoke and fire, and see it in the running game." width="100%">
</p>

<p align="center">
  <a href="https://edgemodders.github.io/EDGEfx/"><img src="docs/assets/brand/badges/docs.svg" alt="docs: read the docs"></a>
  <img src="docs/assets/brand/badges/status.svg" alt="status: in development">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <img src="docs/assets/brand/badges/vscode.svg" alt="runs in: VS Code + REDnode">
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

An effects editor for Cyberpunk 2077 in VS Code: sparks, smoke, fire and the rest, changed in plain terms and tried in the running game. Part of the [EDGE platform](https://edgemodders.ai) by EDGEmodders.

**[Docs](https://edgemodders.github.io/EDGEfx/)** &middot; [Design](docs/design.md) &middot; [Tests](docs/testing.md) &middot; [Changelog](CHANGELOG.md)

> [!NOTE]
> **Status: in development. There is nothing to install yet.** The skeleton of the extension is built (phase X0): a side bar that is still empty. What it stands on is proven in the game ([tests](docs/testing.md), 2026-12-15): effects written by EDGEfx play as the game's own do, with more particles where asked, and a change shows without a restart. Next is X1: finding the game's effects and reading them in plain words.

## The idea

The game's effects are small timelines that play particle systems, lights, decals and sounds. Changing one today means editing raw files by hand. EDGEfx is planned to make that a few steps:

| Planned | What it is |
|---|---|
| Find | The game's effects, by name or by words, with what each one plays |
| Clone and Modify | A copy of your own, so the game's files are not replaced |
| Change | Colour, size, how many, how long, how fast, in plain terms |
| Pictures | Another picture sheet for the particles, picked or made from words |
| Try in Game | The effect played in front of V, in the running game |

Particle effects in the world come first. Screen effects come later.

## Repo layout

| Folder | What |
|---|---|
| `docs/` | The design, the tests, [the packed format](docs/packed-format.md) the game plays its particles from, and the brand images |
| `src/` | The VS Code extension (`edgemodders.edgefx`). `particles/` writes that format from an emitter's readable side, copies an effect under new names, changes how many particles it has |
| `test/` | Unit tests, `npm test` |
| `images/` | The extension's activity bar icon |
| `nexus/` | The Nexus Mods page's source and upload settings (there is no page yet) |
| `tools/smoke/` | Tries the packaged extension in a VS Code of its own |
| `tools/probes/` | Checks against your own copy of the game, through REDbridge |
| `tools/release/`, `release-notes.mjs`, `nexus-zip.mjs`, `check-bbcode.mjs` | Serve the Release workflow |
| `tools/brand/` | Renders the banner, social image, Nexus picture, icon and badges: `.\tools\brand\render.ps1` |

## Build

```powershell
npm install
npm run typecheck
npm run build
npm test
```

Press F5 in VS Code to run it. More in [Dev setup](docs/dev-setup.md).

## Credits

Built on [REDcode](https://github.com/Edgemodders/REDcode), [REDbridge](https://github.com/Edgemodders/REDbridge), [REDnode](https://github.com/Edgemodders/REDnode) and [EDGEmat](https://github.com/Edgemodders/EDGEmat), and on [WolvenKit](https://github.com/WolvenKit/WolvenKit) and the work of the wider Cyberpunk 2077 modding community.

Not affiliated with CD PROJEKT RED. Cyberpunk 2077 is a trademark of CD PROJEKT S.A.

## License

MIT, see [LICENSE](LICENSE).
