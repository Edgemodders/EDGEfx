# EDGE<span class="y">fx</span> docs

EDGEfx is an effects editor for Cyberpunk 2077 in VS Code: find one of the game's effects, make a copy of your own, change it in plain terms, and see it in the running game. It is in early development. There is nothing to install yet.

| Document | What it covers |
|---|---|
| [Design](design.html) | What an effect is in the game, what EDGEfx is to do, the phases, and what was settled |
| [The packed format](packed-format.html) | How the game keeps the settings it plays particles from, worked out from its files |
| [Tests](testing.html) | Every test, with its steps and results |
| [Dev setup](dev-setup.html) | Building, packaging and releasing EDGEfx |
| [Changelog](changelog.html) | What changed in each release |

## Roadmap status

As of 2026-12-15.

| Phase | Status |
|---|---|
| X0 Probes and skeleton | Effects written by EDGEfx play in the game as its own do, and a change shows without a restart. The extension's skeleton installs and opens |
| X1 Read | Planned: find a game effect, and read its timeline and emitters in plain words |
| X2 Change | Planned: Clone and Modify, the plain-terms changes, Try in Game, Add to Project |
| X3 Pictures | Planned: another picture sheet, or one made from words |
| X4 New | Planned: an effect from nothing; emitters added and removed |
| X5 Use | Planned: an effect handed to EDGEbuilder, EDGEdirector and EDGEhack |
| X6 Screen effects | Planned: to be designed |

EDGEfx is not affiliated with CD PROJEKT RED. Source code and issues: [github.com/Edgemodders/EDGEfx](https://github.com/Edgemodders/EDGEfx)
