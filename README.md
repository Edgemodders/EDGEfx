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
> **Status: in development, its first release near. There is nothing to install yet.** Built and [tested in the game](docs/testing.md): the game's 4,382 effects in VS Code's side bar, a page that says what each one plays in plain words, new effects and copies of your own, changed in plain terms, with other colours and pictures, and **Play Live**, with no restart.

![EDGEfx in VS Code: a new effect on the Desk, its page, and the picture its particles are drawn from](docs/assets/shots/editor.png)

## The idea

The game's effects are small timelines that play particle systems, lights, decals and sounds. Changing one by hand means editing raw files. EDGEfx makes that a few steps:

| | What it is |
|---|---|
| Find | The game's effects, by name or by words, with what each one plays |
| [Create](docs/create.md) or clone | A new effect, or a copy of your own, so the game's files are not replaced |
| [Change](docs/change.md) | Colour, size, how many, how long, how fast, in plain terms |
| [Pictures](docs/picture.md) | Another picture sheet for the particles: the game's, an image of your own, or one drawn from words |
| [Play Live](docs/play.md) | The effect played in front of V, in the running game, with no restart |
| [Use it](docs/desk-library.md) | In a REDcode project, as an effect of your own or in place of the game's, and in the EDGE Library |

Adding and removing an effect's parts comes next.

Particle effects in the world come first. Screen effects come later.

## Repo layout

| Folder | What |
|---|---|
| `docs/` | The design, the tests, [the packed format](docs/packed-format.md) the game plays its particles from, and the brand images |
| `src/` | The VS Code extension (`edgemodders.edgefx`). `effects/` lists and describes the game's effects; `particles/` writes that format from an emitter's readable side, copies an effect under new names, changes how many particles it has; `work/` keeps the Desk, the Library's items and the project's files |
| `test/` | Unit tests, `npm test` |
| `media/` | The effect page's style and script |
| `rednode/` | EDGEfx's app for REDnode: plays an effect in front of V ([how to set it up](docs/play.md)) |
| `images/` | The extension's activity bar icon |
| `nexus/` | The [Nexus Mods page](https://www.nexusmods.com/cyberpunk2077/mods/41750)'s source and upload settings |
| `packages/edgefx-mcp/` | The MCP server for assistants, built into one file beside the extension ([Assistants](docs/assistants.md)) |
| `tools/smoke/` | Tries the packaged extension in a VS Code of its own, and the MCP server over stdio |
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
