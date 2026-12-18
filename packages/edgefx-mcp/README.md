# EDGEfx MCP server

[EDGEfx](https://edgemodders.github.io/EDGEfx/), the visual effects editor for the video game Cyberpunk 2077, for AI assistants over MCP. An assistant can find the game's effects by words, read them in plain words, check whether an effect's packed copy (what the game plays) agrees with its settings, play effects in the running game, and copy them to EDGEfx's Desk, a WolvenKit project or the EDGE Library. It reads the game from your own install, through REDbridge.

It runs without VS Code. In VS Code, EDGEfx's **Connect an Assistant (MCP)...** command registers it with Claude Code for you. The tools are described in [Assistants (MCP)](https://edgemodders.github.io/EDGEfx/assistants.html).

Not published to npm yet: the server is the file `dist/server.cjs`, which EDGEfx also carries and puts in `%LOCALAPPDATA%\EDGEfx\server\edgefx-mcp.cjs`.

| Option | Variable | What it sets |
|---|---|---|
| `--project <folder or .cpmodproj>` | `EDGEFX_PROJECT` | The WolvenKit project. Default: a project in the folder the server runs in |
| `--bridge <REDbridge.exe or its folder>` | `REDBRIDGE_EXE` | REDbridge. Default: REDcode's setting, then the newest copy REDnode, EDGEdeck or REDcode fetched |
| `--game <folder>` | `EDGEFX_GAME_PATH` | The game. Default: REDcode's or EDGEdeck's setting, then Steam's libraries |

MIT licence. Not affiliated with CD PROJEKT RED.
