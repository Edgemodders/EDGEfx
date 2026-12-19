# EDGEfx

An effects editor for Cyberpunk 2077, in VS Code. **In early development:** it finds and reads the game's effects, plays them in the game, and takes a copy of your own into a mod; changing a copy comes next.

What it does now:

- **Find.** The game's effects in the side bar, by kind: sparks, fire, smoke and steam, explosions and the rest. Find one by its words, such as "looping steam with sound".
- **Read.** A page for each effect says what it plays in plain words, with its timeline, every emitter and the picture sheets its particles are drawn from.
- **Play in the Game.** The effect plays in front of V in the running game, and stops when you press Stop.
- **Clone.** A copy of your own, so the game's files are not replaced. The Desk keeps what you work on, and Add to Project takes it into your REDcode project.

What it is heading for:

- **Change.** Colour, size, how many, how long and how fast, in plain terms.
- **Pictures.** Another picture sheet for the particles: one of the game's, an image of your own, or one drawn from your description, which needs an OpenAI key of your own.

What it needs:

- REDcode for Cyberpunk 2077, which VS Code installs with it, and the game.
- For Play in the Game: REDnode with Codeware, and EDGEfx's small app for it ([how to set it up](https://edgemodders.github.io/EDGEfx/play.html)).

Docs and the plan: https://edgemodders.github.io/EDGEfx/ · Source and issues: https://github.com/Edgemodders/EDGEfx

Part of the EDGE tools by [EDGEmodders](https://edgemodders.ai/). Not affiliated with CD PROJEKT RED. MIT licence.
