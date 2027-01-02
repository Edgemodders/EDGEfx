<p align="center">
  <img src="docs/assets/brand/banner.png" alt="EDGEfx: the EDGE platform's effects editor for Cyberpunk 2077. Change the game's sparks, smoke and fire, and see it in the running game." width="100%">
</p>

<p align="center">
  <a href="https://edgemodders.github.io/EDGEfx/"><img src="docs/assets/brand/badges/docs.svg" alt="docs: read the docs"></a>
  <img src="docs/assets/brand/badges/status.svg" alt="status: v0.1.1">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <img src="docs/assets/brand/badges/vscode.svg" alt="runs in: VS Code + REDnode">
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

An effects editor for Cyberpunk 2077 in VS Code: sparks, smoke, fire and the rest, changed in plain terms and tried in the running game. Part of the [EDGE platform](https://edgemodders.ai) by EDGEmodders.

**[Getting started](https://edgemodders.github.io/EDGEfx/start.html)** &middot; **[Things to try](https://edgemodders.github.io/EDGEfx/examples.html)** &middot; [Docs](https://edgemodders.github.io/EDGEfx/) &middot; [Design](docs/design.md) &middot; [Tests](docs/testing.md) &middot; [Changelog](CHANGELOG.md)

> [!NOTE]
> **Status: 0.1.1 released on 2027-01-02, tested on game 2.51** ([tests](docs/testing.md)). EDGEfx is on the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=edgemodders.edgefx); [Open VSX](https://open-vsx.org/extension/edgemodders/edgefx) has 0.1.0 until its maintenance is over. It has the game's 4,382 effects in VS Code's side bar, a page that says what each one plays in plain words, new effects and copies of your own, built in parts, changed in plain terms, with other colours and pictures, shapes that shatter into burning pieces, and **Play Live**, with no restart.

![EDGEfx in VS Code: a new effect on the Desk, its page, and the picture its particles are drawn from](docs/assets/shots/editor.png)

## The idea

The game's effects are small timelines that play particle systems, lights, decals and sounds. Changing one by hand means editing raw files, and a change can sit in the file and still not show in the game. EDGEfx makes it a few steps, in plain words:

1. **Find** one of the game's effects, or **Create** a new one.
2. **Clone** it to your Desk, so the game's own file is never touched.
3. **Change** it: bigger, more, longer, faster, another colour, another picture.
4. **Play Live**: see it in front of V in the running game, with no restart.
5. **Add to Project**, as an effect of your own or in place of the game's, and pack your mod with REDcode.

Particle effects in the world come first. Screen effects come later.

## What it does

| | What it is |
|---|---|
| Find | The game's 4,382 effects in the side bar, by kind. **Find an Effect** keeps the ones with every word you type, such as `looping steam with sound`. Each has a page: what it plays in plain words, its timeline, every emitter, and the picture sheets they draw from |
| [Create](docs/create.md) | A new effect from a description, from a plain start (one burst, again and again, many at once, or rising), or from one of ten of the game's: three fires, smoke, steam, dust, two kinds of sparks, electricity and an explosion |
| [Shatter](docs/shatter.md) | A 3D effect: a sphere, cube or plane, or a GLB of your own, breaks into burning pieces that burst, fall or drift apart |
| Clone | **Clone to the Desk** makes a copy of any game effect, under a name of your own |
| [Change](docs/change.md) | **Change...**: bigger or smaller, more or fewer, living longer or shorter, faster or slower, on every emitter or one |
| [Colour](docs/change.md) | **Colour...** opens a colour wheel, and the effect's light takes the colour too. Fire, smoke, sparks and lightning take their colour from heat, so EDGEfx turns their hue as near to your colour as it goes. **Recolour as a Group...** gives many effects one colour at once |
| [Picture](docs/picture.md) | **Picture...** gives an emitter another picture sheet: one of the game's, an image of your own, or one drawn **From Words...** |
| [Check](docs/check.md) | **Check the Packed Copy** says whether the game plays what an editor shows, names each value that differs and why. **Fix** makes the game play what the editor shows |
| [Play Live](docs/play.md) | Plays an effect in the running game, in front of V or, picked in **Where**, on the wall or floor V looks at, until **Stop**. Copies of your own too, with no restart. **Play This** plays one emitter alone. **Install App** puts EDGEfx's small app for REDnode in the game. **Game Tab** runs the game in a tab beside the page, with REDcode 0.10.20 or later |
| [Use it](docs/desk-library.md) | The **Desk** keeps the effects you work on, in folders. **Add to Project** takes them into your REDcode project, and **Replace the Game's Own in the Project...** puts a copy where the game's effect is, so the game plays yours everywhere. **Add to Library** keeps one for good in the EDGE Library |
| [Assistants](docs/assistants.md) | An MCP server with 14 tools, so an AI assistant such as Claude Code can find, read, check, create, change and play effects. **Connect an Assistant (MCP)...** sets it up |

![An effect's page in EDGEfx: Play Live and Stop on top, what it plays in plain words, its timeline, and each emitter with Play This](docs/assets/shots/effect-page.webp)

![The colour wheel on a copy's page, with Brightness, nine colours to pick from, and Save and Play](docs/assets/shots/colour-wheel.webp)

![Picture... with From Words... open: a licking flame described, and a sheet of 64 pictures to be drawn](docs/assets/shots/from-words.webp)

Adding and removing an effect's parts comes in a later version.

## What it costs

Nothing, but for pictures drawn from your words. OpenAI draws those with a key of your own: about $0.11 a sheet of 64 pictures, or about $0.05 for one picture. The price is in the button's tooltip. EDGEfx keeps no key: REDcode's Keys view holds it. Every picture drawn is kept, to use again for free. [What it costs](docs/create.md#what-a-picture-from-words-costs).

## What you need

| | For |
|---|---|
| VS Code 1.90 or later | EDGEfx |
| REDcode | Reading the game's files. VS Code installs it with EDGEfx |
| REDnode 0.78.1 or later, and Codeware 1.14 or later | Playing effects in the game. Not needed to find, change or pack them |
| REDcode 0.10.20 or later | **Game Tab** only |
| An OpenAI key of your own | Pictures from words only |

## Things to try

Each of these passed in [the tests](docs/testing.md): the last in VS Code, the rest in the game too. [Things to try](https://edgemodders.github.io/EDGEfx/examples.html) has them step by step, with pictures.

| Try | How, in short |
|---|---|
| A fire in front of V | Find `lib fire medium`, open `lib_fire_medium`, press **Play Live**, then **Stop** |
| A fire in your own colour | Clone it to the Desk as `My Blue Fire`, press **Colour...**, pick blue, **Save and Play**. The light on the ground turns blue too |
| Bigger or faster sparks | Clone `lib_sparks_impact_small_02`, then **Change...**, **Bigger or smaller**, `3`, **Every emitter**, and **Play Live**. On another copy, **Faster or slower**, `3` |
| Rising green smoke | In **Create**, pick **Rising, again and again** and **Green**, press **Create**, then **Play Live** |
| Puffs in a fire | On a copy of `lib_fire_medium`, press **Picture...** on `fire_main`, pick `fx_smoke_puff_8x8`, **Save and Play**: amber puffs among the flames |
| Green muzzle flashes | Find `w pistol muzzle`, press the palette on top of Effects, pick green, press **Recolour**, and pick your REDcode project, **in place of the game's own**. Pack and install it with REDcode, then fire a pistol in the game |
| A file the game plays wrong | Find `q113 fake shoots`, right-click `q113_fake_shoots`, **Check the Packed Copy**. Clone it, check the copy, and press **Fix** |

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
