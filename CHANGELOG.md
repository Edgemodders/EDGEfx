# Changelog

What changed in each EDGEfx release, for players and modders. Each release takes its notes from its section here.

How to keep it (the Edgemodders convention):

- With each change a player would notice, add a line under **Unreleased**, in its group: **New**, **Changed**, **Fixed** or **Other**. One change per line. Leave out test-only changes.
- Before a release, rename **Unreleased** to `## <version> (<date>)` and start a new empty **Unreleased** above it.
- Links are full URLs, since the same text goes to GitHub and Nexus.

## Unreleased

## 0.1.1 (2027-01-02)

<!-- nexus
New: Shatter, in Create: a sphere, cube, plane or shape of your own breaks into burning pieces
New: Parts: build an effect in layers, with parts from the game's effects, lights, and when each starts
New: Search and Filter on every side bar view, as in every EDGE tool
New: Connect an Assistant has a row for each AI assistant on your PC; 14 tools for assistants
New: Effects opened from REDcode's Game Assets or EDGEdb open in EDGEfx
Fixed: A fire's colour plays as picked (red had played pink, blue cyan)
-->

**New**

- **Parts** on a copy's page: **Add Part...** adds a part, plain, from one of the game's effects or drawn from your words; **Add Light...** adds a light; **Starts at** sets when each part starts; **Remove** takes one away: https://edgemodders.github.io/EDGEfx/parts.html
- **Shatter**, in **Create**: a 3D effect. A sphere, cube or plane, or a GLB of your own (up to 90 triangles), breaks into pieces that each carry the game's fire or a picture of yours, and burst, fall or drift apart. Its piece meshes go along with it to the game, your project and the Library: https://edgemodders.github.io/EDGEfx/shatter.html
- The assistants' server has a twelfth tool, `fx_parts`, which does the same.
- And a thirteenth, `fx_pack`: the first half of `fx_play`, which changes nothing in the game. It packs an effect of yours into EDGEfx's own archive, for EDGEfx's app in the game to play, so an assistant can play effects in a test session you granted there while you are away. `fx_play` still asks first.
- And a fourteenth, `fx_shatter`, for Shatter.
- A game effect opened from another EDGE tool, such as **Open In...** in REDcode's Game Assets or EDGEdb, opens on its EDGEfx page.
- The assistants' server ends its own REDbridge after 15 minutes without a call, and at REDcode's **Stop REDbridge**, to free the memory it holds (about 1 GB). The next call starts it again.
- EDGEfx's app for REDnode 0.2.3: its play, stop and swap are tools for assistants too, run without a click only in a test session you granted in the game (REDnode asks otherwise), and swap takes only EDGEfx's own `edgefx_try.archive`. EDGEfx still plays through 0.2.2.
- **Connect an Assistant (MCP)...** has a **Connect ...** row for each assistant found on your PC: Claude Code and Codex through their own commands, and Claude Desktop, Gemini CLI, Cursor, Windsurf and OpenCode by an entry written into their own settings file, after keeping a copy of it. Each row says whether EDGEfx is already connected, and when the EDGE plugin already brings EDGEfx to Claude Code, it adds nothing, since a second registration would run every tool twice: https://edgemodders.github.io/EDGEfx/assistants.html
- An API for other extensions: they can make, change and play an effect through EDGEfx, in a folder of their own. EDGEfactory's effect blocks use it: https://edgemodders.github.io/EDGEfx/api.html
- In EDGEkit, a book at the top of EDGEfx's side bar opens EDGEfx's wiki: https://edgemodders.ai/wiki/edgefx/
- Every book, that one and each view's, opens its page in a tab of the editor, which has its own **Open in External Browser**. An editor without a browser of its own opens the system browser, as before.
- **Filter...**, the funnel on top of every view (Effects, Desk, Project, Library), narrows what it shows to the rows with your words as typed in their name or path, and keeps their folders. It stays on until **Clear the Filter**; while it is on, the funnel is filled, a line above the rows says what the search and the filter keep (such as `Search "lib fire medium": 4 found · Filter "badlands": 1 of 4`), and the view's header says `search · filter`. A folder you fold while filtering stays folded until a new filter finds something in it.

**Changed**

- **Find an Effect** is now **Search...**, and **Show All Effects** is **Clear the Search**, as in every EDGE tool. A filter narrows the search's hits, and clearing one keeps the other. Every Clear is one button with the same icon as in the other EDGE tools: with a filter and a search both on, it clears the filter first, then the search.

**Fixed**

- A colour picked for a fire, sparks or smoke whose colour comes from heat now plays as picked: red played pink and blue cyan, a little too far round the colour wheel.
- **Play This** says that the effect's lights and sounds still play with the part.
- **Play Live** shows that it plays in every colour theme, with a ring set off by a gap. In the REDnode HUD theme, a lit **Play Live** looked like an unlit one.
- The keyboard's ring on a button is cyan, with square corners as in the other EDGE tools: in the REDnode HUD theme its yellow read like a button switched on.

## 0.1.0 (2026-12-20)

<!-- nexus
New: The game's 4,382 effects in VS Code's side bar, found by words, each with a page that says what it plays
New: Create starts a new effect, plain or from one of the game's
New: Change a copy of your own: size, how many, how long, how fast, and its colour on a wheel
New: Give an effect's particles another picture, the game's or an image of your own
New: Play Live plays it in the running game, with no restart
New: Add to Project, as an effect of your own or in place of the game's; folders, and one colour for many at once
Needs: VS Code 1.90 and REDcode; REDnode and Codeware to play effects in the game
-->

The first release.

**New**

- The game's effects in the side bar, by kind and by where they belong: 4,382 in game 2.51. They are read once, in about 20 seconds, and again after a game update. **Find an Effect** leaves the ones that have every word you type, such as "looping steam with sound".
- A page for each effect: what it plays in plain words, its timeline, every emitter, and the picture sheets its particles are drawn from.
- **Create**, at the top of the side bar: a new effect from a description, from a plain start (one burst, again and again, many at once, or rising), or from a fire, smoke, steam, dust, sparks, electricity or an explosion of the game's: https://edgemodders.github.io/EDGEfx/create.html
- **Play Live** plays an effect in the running game, in front of V or on the wall or floor V looks at, until **Stop**. Your own copies go there through EDGEfx's own small archive, with no restart. **Play This** plays one emitter alone. Needs REDnode, and EDGEfx's small app for it, which **Install App** puts in the game: https://edgemodders.github.io/EDGEfx/play.html
- **Game Tab**, beside **Play Live**, runs the game in a tab next to the effect's page. It shows when your REDcode has **Run Game in Tab**.
- **Clone to the Desk** makes a copy of a game effect under a name of your own. The **Desk** keeps the effects you work on, in folders if you like. **Add to Project** takes one into your REDcode project, and **Replace the Game's Own** a whole folder at once. The **Project** view shows what it has.
- **Add to Library** keeps an effect for good in the EDGE Library, the folder every EDGE tool shares. **Refresh from Library** brings a project up to the Library's version: https://edgemodders.github.io/EDGEfx/desk-library.html
- **Change...** a copy in plain terms: bigger or smaller, more or fewer, living longer or shorter, faster or slower, on every emitter or one. Each change goes into the packed copy the game plays too: https://edgemodders.github.io/EDGEfx/change.html
- **Colour...** opens a colour wheel. The effect's light takes the colour too. **Recolour as a Group...** gives many effects one colour at once.
- **Picture...** gives an emitter another picture sheet: one of the game's, from a gallery that plays them, or an image of your own: https://edgemodders.github.io/EDGEfx/picture.html
- **From Words...**, in **Picture...**, and **Generate**, in **Create**, draw a picture sheet from your description. OpenAI draws it, with a key of your own, for about $0.11 a sheet. The button's tooltip says the price.
- **Replace the Game's Own in the Project...** puts your copy where the game's effect is, so the game plays yours everywhere it played that one.
- **Check the Packed Copy** says whether the game plays what an editor shows, names each value that differs and why, and **Fix** makes the game play what the editor shows. For an effect, or any `.effect` or `.particle` file: https://edgemodders.github.io/EDGEfx/check.html
- **An MCP server for AI assistants**, such as Claude Code: find, describe, check, create and change effects, give them other pictures, play them in the game, and copy them to the Desk, a project or the Library. **Connect an Assistant (MCP)...** registers it: https://edgemodders.github.io/EDGEfx/assistants.html

Needs REDcode, which reads the game's files and which VS Code installs with it.
