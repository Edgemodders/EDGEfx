# Changelog

What changed in each EDGEfx release, for players and modders. Each release takes its notes from its section here.

How to keep it (the Edgemodders convention):

- With each change a player would notice, add a line under **Unreleased**, in its group: **New**, **Changed**, **Fixed** or **Other**. One change per line. Leave out test-only changes.
- Before a release, rename **Unreleased** to `## <version> (<date>)` and start a new empty **Unreleased** above it.
- Links are full URLs, since the same text goes to GitHub and Nexus.

## Unreleased

Nothing is released yet.

**New**

- The game's effects in the side bar, by kind and by where they belong: 4,382 in game 2.51. They are read once, in about 20 seconds, and again after a game update.
- **Find an Effect** leaves the ones that have every word you type, such as "looping steam with sound".
- A page for each effect: what it plays in plain words, its timeline, every emitter, and the picture sheets its particles are drawn from, with how many of a sheet's pictures each plays.
- **Play in the Game** plays an effect in front of V, and **Stop** stops it. Needs REDnode and EDGEfx's small app for it: https://edgemodders.github.io/EDGEfx/play.html
- **Clone to the Desk** makes a copy of a game effect under a name of your own. The **Desk** keeps the effects you work on, and **Add to Project** takes one into your REDcode project, under the mod's own name. A copy cannot be changed or played in the game yet.
- The **Project** view shows the effects and particle systems of the project open in REDcode.
- **Add to Library** keeps an effect for good in the EDGE Library, the folder every EDGE tool shares, for use in any project. **Refresh from Library** brings a project up to the Library's version: https://edgemodders.github.io/EDGEfx/desk-library.html
- **Check the Packed Copy** says whether each emitter's packed copy, which the game plays, agrees with the settings an editor shows, and names each value that differs. **Check an Effect File...** does it for any `.effect` or `.particle` on disk: https://edgemodders.github.io/EDGEfx/check.html
- **An MCP server for AI assistants**, such as Claude Code: find, describe and check effects, create and change them, give them other pictures, play them in the game, and copy them to the Desk, a project or the Library. **Connect an Assistant (MCP)...** registers it, and VS Code's own agents see it by themselves: https://edgemodders.github.io/EDGEfx/assistants.html
- **Change...** a copy of your own in plain terms: bigger or smaller, more or fewer, living longer or shorter, faster or slower, another colour, or another hue for fire, smoke and lightning, on every emitter or one. Each change goes into the packed copy the game plays too: https://edgemodders.github.io/EDGEfx/change.html
- **Colour...** opens a colour wheel, with **Save and Play** to try it at once. The effect's light takes the colour too.
- **Replace the Game's Own in the Project...** puts your copy where the game's effect is, so the game plays yours everywhere it played that one.
- **Recolour as a Group...** gives many effects one colour at once, such as all of the Blackwall's, and asks where they go.
- **Folders on the Desk** keep effects together. A whole folder can go into a project at once.
- **Picture...** gives an emitter another picture sheet: one of the game's, from a gallery that plays them, or an image of your own: https://edgemodders.github.io/EDGEfx/picture.html
- **Create**, at the top of the side bar: a new effect from a description, from a plain start (one burst, again and again, many at once, or rising), or from a fire, smoke, steam, dust, sparks, electricity or an explosion of the game's. It goes on the Desk and its page opens: https://edgemodders.github.io/EDGEfx/create.html
- **From Words...**, in **Picture...**, draws an emitter's picture sheet from your description. OpenAI draws it, with a key of your own, and the button's tooltip says what it costs.
- **Rename...** gives an effect on the Desk another name.
- **Try in Game**: **Play in the Game** plays your own copies too, from the Desk, a project or the Library, through EDGEfx's own small archive swapped into the running game. **Play Only This**, on each emitter of a page, plays that part of an effect alone. **Stop** is in the status bar while something plays, and the button of what plays stays lit. **Where V looks** plays it on the wall or floor V looks at. The app in the game is now 0.2.0 and asks to swap archives: https://edgemodders.github.io/EDGEfx/play.html
- Needs REDcode, which reads the game's files.
