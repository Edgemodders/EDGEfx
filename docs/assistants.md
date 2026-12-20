---
title: Assistants (MCP)
---

# Assistants (MCP)

EDGEfx has an MCP server, so an AI assistant such as Claude Code can work with Cyberpunk 2077's effects with you. It can find the game's effects by words, read them in plain words, check whether an effect's packed copy agrees with its settings, play effects in the running game, and copy them to the Desk, a project or the EDGE Library. The server runs without VS Code, and reads the game from your own install through REDbridge.

Its tools grow with EDGEfx: each feature gets its tool when it works in the editor.

## Connecting Claude Code

1. In VS Code, open EDGEfx's Effects or Desk view, then its **...** menu, and pick **Connect an Assistant (MCP)...**. The Command Palette has it too.
2. Pick **Connect Claude Code**. It registers EDGEfx for every Claude Code session.
3. Start a new Claude Code session, in the folder of your WolvenKit project for its effects. Claude Code's `/mcp` lists `edgefx` with its eleven tools.

The other choices copy the command, or a JSON entry for another MCP client, or show the server file. VS Code's own agents (1.101 and later) see the tools without this.

## What it can do

| Tool | What it does | Asks first |
|---|---|---|
| `fx_find` | Searches the game's effects by words, as Find an Effect does. The first call reads every effect, about 20 seconds | No |
| `fx_describe` | An effect in plain words, as its page in EDGEfx: timeline, emitters, materials, picture sheets | No |
| `fx_check` | [Checks the packed copy](check.html) of a game effect or of a file on disk, and names each value that differs, with a report | No |
| `fx_desk` | What is on the Desk, in the EDGE Library, and among a project's effect files | No |
| `fx_clone` | A copy of a game effect on the Desk, under a name of yours | Yes |
| `fx_add` | An effect from the Desk or the Library into a project, or from the Desk into the Library | Yes |
| `fx_change` | [Changes a copy of yours](change.html) in plain terms: size, count, life, speed, colour, hue, on every emitter or one. It also fixes a file whose changes do not show in the game | Yes |
| `fx_create` | [A new effect](create.html) on the Desk: one burst, again and again, many at once, rising, or a copy of one of ten effects of the game's. Its picture can be one on disk, or drawn from a description | Yes |
| `fx_picture` | [Another picture](picture.html) for one emitter of an effect of yours: a sheet of the game's, one on disk, or drawn from a description | Yes |
| `fx_play` | Plays an effect in the running game, as [Play Live](play.html) does: one of the game's, a file of your own (Try in Game), or one emitter alone (Play This), in front of V or where V looks | Yes |
| `fx_stop` | Stops it | No |

Claude Code asks you before every call of a tool marked **Asks first**, in every permission mode.

## Pictures drawn from words cost money

`fx_create` and `fx_picture` draw a picture only when they are given words for one (`drawFrom`). OpenAI draws it, on your own key, for about $0.11 a sheet. Claude Code asks you before each of these calls, and shows what it was asked to draw. The server tells the assistant to say the price and to have your yes first; other MCP clients may not ask by themselves.

The key is the one in REDcode's Keys view, or `OPENAI_API_KEY` in the server's environment. It is never in an answer to the assistant. A picture drawn once is kept, and `fx_desk` lists it, to use again for free.

## What it needs

| Part | Why |
|---|---|
| Node 20 or later, or VS Code | To run the server. In VS Code, EDGEfx runs it with VS Code's own Node |
| REDbridge and .NET 10 | They read the game's files. REDcode or REDnode's Mod Manager fetch both. The server finds the newest copy |
| Cyberpunk 2077, game 2.5 or later | Its effects are read from your install. The server finds Steam's, or the one REDcode or EDGEdeck is set to |
| REDnode 0.78.1 or later, Codeware, and EDGEfx's app | Only for `fx_play` and `fx_stop`: [Play in the game](play.html) |

## Without VS Code

The server is one file, `edgefx-mcp.cjs`, in EDGEfx's own folder (`%LOCALAPPDATA%\EDGEfx\server`) once EDGEfx has started in VS Code. Any MCP client runs it over stdio with Node 20 or later. It is not on npm yet.

| Option | Variable | What it sets |
|---|---|---|
| `--project <folder or .cpmodproj>` | `EDGEFX_PROJECT` | The WolvenKit project. Default: a project in the folder the server runs in; each call can also name one |
| `--bridge <REDbridge.exe or its folder>` | `REDBRIDGE_EXE` | REDbridge |
| `--game <folder>` | `EDGEFX_GAME_PATH` | The game |
