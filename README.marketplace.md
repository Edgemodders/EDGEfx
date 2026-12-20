# EDGEfx

An effects editor for Cyberpunk 2077, in VS Code: sparks, fire, smoke, explosions and the rest, changed in plain terms and played in the running game.

New here? [Getting started](https://edgemodders.github.io/EDGEfx/start.html) sets it up step by step. [Things to try](https://edgemodders.github.io/EDGEfx/examples.html) has small examples to follow.

![The page of one of the game's fires: Play Live, its timeline, and each of its parts with Play This](https://raw.githubusercontent.com/Edgemodders/EDGEfx/main/docs/assets/shots/effect-page.webp)

## What it does

- **Find.** The game's effects in the side bar, by kind: 4,382 in game 2.51. **Find an Effect** finds one by its words, such as "looping steam with sound".
- **Read.** A page for each effect says what it plays in plain words, with its timeline, every emitter and the pictures its particles are drawn from.
- **Create.** A new effect from a plain start (one burst, again and again, many at once, or rising), from a fire, smoke, steam, dust, sparks, electricity or an explosion of the game's, or from a description.
- **Clone.** **Clone to the Desk** makes a copy of any game effect under a name of your own.
- **Change.** **Change...** makes a copy bigger or smaller, more or fewer, living longer or shorter, faster or slower. **Colour...** opens a colour wheel, and the effect's light takes the colour too. Fire, sparks and lightning take their colour from heat, so only their hue turns. **Recolour as a Group...** gives many effects one colour at once.
- **Pictures.** **Picture...** gives a part another picture sheet: one of the game's, an image of your own, or one drawn from your description (**From Words...**).
- **Play Live.** The effect plays in the running game, in front of V or where V looks, with no restart of the game. It plays until you press **Stop**: one that ends by itself starts again a second later. **Play This** plays one part alone.
- **Check.** **Check the Packed Copy** says whether the game plays what an editor shows, for an effect or any `.effect` or `.particle` file, and **Fix** makes it so.
- **Use it.** **Add to Project** takes an effect into your REDcode project, as one of your own, or in place of the game's with **Replace the Game's Own in the Project...**. **Add to Library** keeps it in the EDGE Library for other mods.
- **Assistants.** An MCP server with 11 tools lets an AI assistant such as Claude Code do this with you.

![The colour wheel on a copy's page: Brightness, nine swatches, and which parts it is for](https://raw.githubusercontent.com/Edgemodders/EDGEfx/main/docs/assets/shots/colour-wheel.webp)

![Picture... with From Words... open: a flame described, a sheet of 64 pictures, and the Generate button](https://raw.githubusercontent.com/Edgemodders/EDGEfx/main/docs/assets/shots/from-words.webp)

![The Desk, the Project and the Library in EDGEfx's side bar](https://raw.githubusercontent.com/Edgemodders/EDGEfx/main/docs/assets/shots/desk-project-library.webp)

## What it needs

| | |
|---|---|
| Always | VS Code 1.90 or later, the game, and REDcode for Cyberpunk 2077, which VS Code installs with EDGEfx |
| To play effects in the game | REDnode 0.78.1 or later, and Codeware 1.14 or later. **Install App** puts EDGEfx's small app for it in the game ([how to set it up](https://edgemodders.github.io/EDGEfx/play.html)) |
| For **Game Tab** (the game in a tab beside the page) | REDcode 0.10.20 or later. Without it, put the game in a window beside VS Code |
| Only for pictures from words | An OpenAI key of your own. OpenAI charges you about $0.11 a sheet, or about $0.05 for one picture. The button's tooltip says the price ([what it costs](https://edgemodders.github.io/EDGEfx/create.html#what-a-picture-from-words-costs)) |

Nothing else costs money.

It works with particle effects in the world. Adding and removing an effect's parts comes in a later version. Screen effects come later.

Docs: https://edgemodders.github.io/EDGEfx/ · Source and issues: https://github.com/Edgemodders/EDGEfx

Part of the EDGE tools by [EDGEmodders](https://edgemodders.ai/). Not affiliated with CD PROJEKT RED. MIT licence.
