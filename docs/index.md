# EDGE<span class="y">fx</span> docs

EDGEfx is an effects editor for Cyberpunk 2077 in VS Code: find one of the game's effects, make a copy of your own, change it in plain terms, and see it in the running game. It is in early development. There is nothing to install yet.

| Document | What it covers |
|---|---|
| [Design](design.html) | What an effect is in the game, what EDGEfx is to do, the phases, and what was settled |
| [Play in the game](play.html) | Setting up EDGEfx's app for REDnode, and what Play does |
| [The Desk, the Project and the Library](desk-library.html) | Your own copies of effects: where they are kept, and how they get into a mod |
| [Create a new effect](create.html) | From a description, from a plain start, or from one of the game's |
| [Change an effect](change.html) | Bigger, more, longer, faster, another colour or hue, on a copy of your own |
| [Another picture](picture.html) | Another picture sheet for an emitter, from the game, an image of your own, or your words |
| [Check what the game plays](check.html) | Whether the game plays what your editor shows, why not, and how to fix it |
| [Assistants (MCP)](assistants.html) | EDGEfx's tools for AI assistants such as Claude Code |
| [The packed format](packed-format.html) | How the game keeps the settings it plays particles from, worked out from its files |
| [Tests](testing.html) | Every test, with its steps and results |
| [Dev setup](dev-setup.html) | Building, packaging and releasing EDGEfx |
| [Changelog](changelog.html) | What changed in each release |

## Roadmap status

As of 2026-12-19.

| Phase | Status |
|---|---|
| X0 Probes and skeleton | Effects written by EDGEfx play in the game as its own do, and a change shows without a restart. The extension's skeleton installs and opens |
| X1 Read | Done, tested in the game on 2026-12-19: the game's effects by kind, found by words, read in plain words, and played in the game |
| X2 Change | The plain-terms changes, colours, Try in Game, and the Desk, Project and Library views, tested in the game on 2026-12-19. Planned: each setting by hand |
| X3 Pictures | Another picture sheet, from the game or an image of one's own, or one made from words: tested in the game on 2026-12-19 |
| X4 New | Begun: Create makes a new effect with one emitter, tested in the game on 2026-12-19. Next: parts added and removed, then **Detail...**, the other textures a part's material reads, then EDGEmat materials on solid pieces |
| X5 Use | Planned: an effect handed to EDGEbuilder, EDGEdirector and EDGEhack |
| X6 Screen effects | Planned: to be designed |

EDGEfx is not affiliated with CD PROJEKT RED. Source code and issues: [github.com/Edgemodders/EDGEfx](https://github.com/Edgemodders/EDGEfx)
