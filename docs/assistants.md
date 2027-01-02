---
title: Assistants (MCP)
---

# Assistants (MCP)

EDGEfx comes with an MCP server, so an AI assistant such as Claude Code can work on Cyberpunk 2077's effects with you. You ask in plain words. The assistant can:

- find the game's effects by words, and read one in plain words;
- check whether the game plays what an editor shows;
- clone an effect to the Desk, create a new one, add or take away its parts, change it, and give it another picture;
- play it in the running game, and stop it;
- copy it into your project or the EDGE Library.

It works on the same Desk as EDGEfx in VS Code. A copy the assistant makes shows on your Desk, and a copy you make there is one the assistant can change.

The server can also run without VS Code. It reads the game's files from your own install, through REDbridge.

## Connect an assistant

1. In EDGEfx's side bar, open the **...** menu of the **Effects** view or the **Desk** view, and pick **Connect an Assistant (MCP)...**. The Command Palette has it too, as **EDGEfx: Connect an Assistant (MCP)...**.
2. The list has a **Connect ...** row for each assistant EDGEfx finds on your PC: Claude Code, Codex, Claude Desktop, Gemini CLI, Cursor, Windsurf and OpenCode. Pick yours. EDGEfx registers itself for every session of it, in place of an older registration: through Claude Code's and Codex's own commands, and for the others by writing its entry into their own settings file. It says "EDGEfx is connected to ...".
3. Start a new session of it. Start it in your project's folder (the one with the `.cpmodproj` file), so its effects go there.
4. In Claude Code, type `/mcp`: it lists `edgefx` with fourteen tools.

| Row | Shows when | What it does |
|---|---|---|
| **Connect Claude Code** | Claude Code is on the PC: its `claude` command, or its settings in your user folder | Runs `claude mcp add --scope user edgefx ...`, after removing EDGEfx's earlier registration, also one made for the open folder only |
| **Connect Codex** | Codex is on the PC: its `codex` command, or its `.codex` folder | Runs `codex mcp add edgefx ...`, after removing EDGEfx's earlier one |
| **Connect Claude Desktop** | `%APPDATA%\Claude` is there, or the package's own copy under `%LOCALAPPDATA%\Packages\Claude_...\LocalCache\Roaming\Claude` | Quit Claude Desktop from its icon by the clock first. Writes EDGEfx's entry into `claude_desktop_config.json`; then start Claude Desktop again |
| **Connect Gemini CLI** | `.gemini` in your user folder | Writes it into `.gemini\settings.json`. Start a new session |
| **Connect Cursor** | `.cursor` in your user folder | Writes it into `.cursor\mcp.json`. Cursor takes it at its next start, or in its settings' MCP list |
| **Connect Windsurf** | `.codeium\windsurf` in your user folder | Writes it into `mcp_config.json` there. Refresh Windsurf's MCP list, or start it again |
| **Connect OpenCode** | `.config\opencode` in your user folder | Writes it into `opencode.json` there, in OpenCode's own shape. Start a new session |
| **Copy the ... command**, **Copy the ... entry** | With each assistant found | Copies the same registration: a line to paste in a terminal, or the entry to paste into the app's settings file yourself |
| **Copy a JSON entry** | Always | Copies the server's entry for another MCP client's settings file |
| **Reveal the server file** | Always | Shows `edgefx-mcp.cjs` in Explorer |

Each **Connect ...** row says how EDGEfx reaches that assistant now: **connected**, **connected in this folder only**, or **connected by the EDGE plugin**. In the last case the plugin already brings EDGEfx's tools to Claude Code, and EDGEfx adds nothing: a second registration beside it would run every tool twice. The row then has no copy row either. When the plugin carries EDGEfx and Claude Code has an entry of EDGEfx's own too, the row says **connected twice**: every tool runs twice. Picking it changes nothing and offers **Copy the Remove Command**, the line that takes away the entry of its own and leaves the plugin's. EDGEfx never removes it itself, since some keep their own on purpose, such as a newer server than the plugin's.

Before EDGEfx writes into an app's settings file, it keeps the file as it was beside it (`<file>.<date and time>.edgefx-backup`), and every other entry in it stays. A settings file that is a link, such as one kept in a dotfiles folder, is written where it points, so the link stays. A file that is not plain JSON, such as one with comments, is left as it is: EDGEfx says so and offers **Copy the Entry**, to add it yourself. EDGEfx finds these apps by their settings folder alone, without starting them, so an app removed with its folder left behind still has a row.

When an assistant's command is not on the PATH (Claude Code's VS Code extension keeps its own), EDGEfx says so and offers **Copy the Command**, to run it where the assistant works. When Node 20 or later is not on the PATH, the server runs with VS Code's own Node, and EDGEfx says so: connect again if VS Code moves. If an assistant refuses the new registration after the old one was removed, EDGEfx says that it has none now.

VS Code's own chat (VS Code 1.101 and later, with its AI features on) is given the server by EDGEfx with no step of yours. This is not tried by hand yet: unverified. Claude Code does not read what EDGEfx gives the editor, in any editor, so it needs **Connect Claude Code**. EDGEkit turns the editor's own chat off, so there **Connect Claude Code** is the way, and the list does not mention the editor's chat.

## The fourteen tools

| Tool | What it does | Asks first |
|---|---|---|
| `fx_find` | Finds the game's effects by words, as **Search...** in the Effects view does. Every word has to begin one of an effect's words: its path, its kind, its emitters' names, "loops" or "once", and whether it has light, sound, decals or screen effects. The first call reads every effect of the game, about 20 seconds; then the list is kept until the game updates | No |
| `fx_describe` | One effect in plain words, as its page in EDGEfx says it: whether it loops and how long it is, its timeline, and each emitter's particles, size, movement, material, colour and picture sheet. For a game effect or a file on disk | No |
| `fx_check` | [Checks the packed copy](check.html) of a game effect or a file on disk. It names each value that differs, with both values, and gives the same report as **Check the Packed Copy** | No |
| `fx_desk` | What is on the Desk, in the EDGE Library, and among your project's effect files, and the pictures made from words before | No |
| `fx_clone` | Copies one of the game's effects to the Desk under a name of yours. The game's own file is not touched | Yes |
| `fx_add` | Copies an effect from the Desk or the Library into your project, or from the Desk into the Library. It will not write over a file or a Library item unless told to. The Library has to be set up first, with **Add to Library** in any EDGE tool in VS Code | Yes |
| `fx_change` | [Changes a copy of yours](change.html): size, how many, how long they live, how fast they start, colour, or hue. On every emitter, or one. It also has **fix**, which makes the game play what an editor shows | Yes |
| `fx_create` | [Creates a new effect](create.html) on the Desk, as the **Create** view does: a plain start, or one of the game's ten. Its picture can be an image on disk, or drawn from a description | Yes |
| `fx_shatter` | [Shatters a shape](shatter.html) on the Desk, as **Create**'s Shatter does: a sphere, cube or plane, or a GLB file of up to 90 triangles, breaks into burning pieces that burst, fall or drift. Its pieces can carry an image on disk, or one drawn from a description | Yes |
| `fx_parts` | [Parts](parts.html) of an effect of yours: adds one (plain, one of the game's, or drawn from a description), adds a light, moves one to another start, or takes one away | Yes |
| `fx_picture` | [Gives one emitter another picture](picture.html): a sheet of the game's, an image on disk, or one drawn from a description | Yes |
| `fx_play` | [Plays an effect in the running game](play.html), in front of V or where V looks, until `fx_stop`: one of the game's, a file of your own, or one emitter alone | Yes |
| `fx_pack` | `fx_play`'s first half, which changes nothing in the game: packs a file of your own, or one emitter alone, into EDGEfx's own archive in EDGEfx's own folder, and answers it with the request that plays it. EDGEfx's app in the game then swaps it in and plays it. For an assistant that plays effects in a test session you granted in the game, while you are away (your yes, 2026-12-29) | No |
| `fx_stop` | Stops what `fx_play` started | No |

EDGEfx's app in the game (0.2.3 and later) offers its own `play`, `stop` and `swap` to assistants through REDnode, as `edgefx__play` and so on, with `hello` read only. REDnode asks before each, except in a test session you granted in the game. With `fx_pack` they play an effect of yours while you are away (your yes, 2026-12-29). `swap` takes no archive but EDGEfx's own `edgefx_try.archive`.

### Which ask first

Eight tools write a file or touch the game: `fx_clone`, `fx_add`, `fx_change`, `fx_create`, `fx_shatter`, `fx_parts`, `fx_picture` and `fx_play`. The server marks them so that Claude Code asks you before every call of these, and shows what the assistant asked for. You say yes or no each time. That it asks in every permission mode is from the code only, not tried by hand: unverified.

The other six only read, pack into EDGEfx's own folder, or stop what plays: `fx_find`, `fx_describe`, `fx_check`, `fx_desk`, `fx_pack` and `fx_stop`. They run without asking.

Other MCP clients may not ask by themselves.

### What each change means

`fx_change` takes one or more changes at once:

| Change | What it does |
|---|---|
| size | How big the particles are, by so many times: 2 is twice, 0.5 is half |
| count | How many particles there are, by so many times |
| life | How long each particle lives, by so many times |
| speed | How fast they start, by so many times |
| colour | Sets a colour: red, orange, yellow, green, cyan, blue, purple, pink, white, or `#rrggbb`. Fire, sparks and lightning take their colour from heat, so they turn as near to it as their hue goes |
| hue | Turns fire, smoke, sparks and lightning round the colour wheel, by how far you say, from 0 to 1 |
| fix | Writes what an editor shows into the packed copy the game plays, for a file `fx_check` says differs |

It changes only your own copies: on the Desk, in a project or in the Library. Never the game's own: `fx_clone` copies one first. Each change goes into the packed copy the game plays too, as in VS Code.

### How a new effect starts

`fx_create` starts from one of these, as the **Create** view does:

| Start | How it plays |
|---|---|
| One burst | One large burst, once |
| One spot, again and again | One spot, again and again, until stopped |
| Many at once, scattered | About fourteen small ones, scattered, once |
| Rising, again and again | They climb, again and again |
| Ten of the game's | Fire small, medium and large; smoke rising slowly; steam pouring; dust kicked up; sparks from welding and from a hit; electricity; a small explosion |

Any start can take a colour. A plain start shows a puff of the game's smoke until it gets a picture. It also takes a width in metres (1.5 by default) and a life in seconds (2 by default). A picture, from words or from an image on disk, is for the plain starts only: a copy of one of the game's comes with its own pictures, and `fx_picture` changes them afterwards.

## Pictures drawn from words cost money

Only one thing costs money: a picture drawn from words. That is `fx_create`, `fx_shatter`, `fx_parts` or `fx_picture` called with a description to draw (`drawFrom`). Everything else is free.

| What is drawn | Price | Takes |
|---|---|---|
| A sheet of 64 pictures of one motion (8 by 8) | About $0.11 | About a minute |
| One still picture (`fx_picture` only) | About $0.05 | |

OpenAI draws it, on your own key. The prices are near, not exact.

- **You are asked each time.** The server tells the assistant to say the price and have your yes first, and not to draw again for a better one without asking. Claude Code also asks before each call, as above.
- **The answer says what it cost.**
- **A picture is kept.** It goes in `%LOCALAPPDATA%\EDGEfx\made`, and `fx_desk` lists it, so the assistant can use it again for free. So can you, in **Picture...**.
- **Mistakes are caught before anything is drawn**, such as a name already on the Desk, or a description for a copy of one of the game's effects.
- **The key** is the one in REDcode's **Keys** view, which every EDGE tool shares, or `OPENAI_API_KEY` in the server's environment. It goes to OpenAI and nowhere else. It is never in an answer to the assistant.

## Try these

Three requests that passed in the owner's runs, word for word. Type them in a new Claude Code session, after **Connect Claude Code**.

### 1. Find, clone, play and stop

**Before:** for the playing, the game running with a save loaded, and EDGEfx's app for REDnode ([Play in the game](play.html)).

| | Type | You should see |
|---|---|---|
| 1 | "Find a looping steam effect with sound and describe it" | An effect of the game and what it plays, with no question first |
| 2 | "Clone it to my Desk as Test Steam" | It asks you first. Then **Test Steam** is on EDGEfx's Desk in VS Code |
| 3 | Ask it to play the effect, then to stop it | It asks you first to play. The steam plays in front of V, and stops |

When you are done, remove **Test Steam** from the Desk in VS Code. The assistant has no tool to remove one.

### 2. Create a new effect from words

This costs about $0.11 at OpenAI.

**Before:** an OpenAI key in REDcode's **Keys** view. For step 2, the game as in example 1.

| | Type | You should see |
|---|---|---|
| 1 | "Create a new effect for my Cyberpunk mod: a burst of orange magic with curling sparks, 2 metres wide. Draw its picture." | It names the price and asks you first. After about a minute the effect is on your Desk |
| 2 | With the game running, ask it to play that effect | The burst plays, with its own picture, in orange |

### 3. Use a picture again, for free

**Before:** a copy named **Fast Sparks** on your Desk (clone `lib_sparks_impact_small_02`, in VS Code or by asking), a picture of flames you made from words before (with **From Words...** on a [Picture page](picture.html), or with `fx_create`), and the game as in example 1. If your picture is of something else, name it by its words in place of "the flame picture".

| | Type | You should see |
|---|---|---|
| 1 | "Give Fast Sparks' first emitter the flame picture I made before, and play it." | It finds the picture, asks you first, and draws no new one. The effect plays with the flame picture |

## Where you see the results

What the assistant puts on the Desk or in a project shows in EDGEfx's views in VS Code, as if you had done it there.

![EDGEfx's Desk, Project and Library views in VS Code](assets/shots/desk-project-library.webp)

`fx_describe` says an effect in the words of its page in EDGEfx.

![The page of the game's lib_fire_medium in EDGEfx](assets/shots/effect-page.webp)

`fx_check` gives the same report as **Check the Packed Copy**, as text for the assistant to show you.

![A check's report: the game does not play what the editor shows, for 1 of 2 emitters](assets/shots/check-differs.webp)

The page has a **Fix** button. With an assistant, the same fix is `fx_change` with **fix**.

## What it cannot do yet

These are in EDGEfx in VS Code, and have no tool yet:

| In VS Code | With an assistant |
|---|---|
| **Recolour as a Group...** | One effect at a time, with `fx_change` |
| **Replace the Game's Own in the Project...** | No tool. `fx_add` puts an effect in a project under your mod's own name, never in place of the game's |
| **Rename...**, **Duplicate...**, **Move to Folder...**, **Remove from the Desk...** | No tool |
| **Remove from Project...**, **Remove from Library**, **Refresh from Library**, **Copy to the Desk** | No tool |
| **Install App** and **Game Tab** | No tool: use VS Code |

## What it needs

| Part | Why |
|---|---|
| Node 20 or later, or VS Code | To run the server. When Node 20 or later is not on the PATH, **Connect Claude Code** runs it with VS Code's own Node |
| REDbridge and .NET 10 | They read the game's files. REDcode or REDnode's Mod Manager fetch both. The server finds the newest copy |
| Cyberpunk 2077 | Its effects are read from your install. The server finds Steam's, or the one REDcode or EDGEdeck is set to. For GOG or Epic, set REDcode's game folder, or give `--game`. EDGEfx is tried on game 2.51 |
| REDnode 0.78.1 or later, Codeware 1.14 or later, and EDGEfx's app | Only for `fx_play` and `fx_stop`. See [Play in the game](play.html). **Install App** in VS Code puts the app in the game |
| An OpenAI key | Only for pictures drawn from words |

### What it writes to the game folder

Only `fx_play` writes there, and only for a file of your own or one emitter alone. It packs the effect into EDGEfx's own archive, `edgefx_try.archive`. EDGEfx's app puts that in the game's `archive\pc\mod` and swaps it into the running game. The archive holds only what was tried last, and stays there until you delete it. That is **Try in Game**, as in VS Code. It plays under `edgefx\try\`, so it never replaces a mod's file. For this, EDGEfx's app must be allowed to swap archives in REDnode's Mod Manager ([Play in the game](play.html)).

## Without VS Code

The server is one file, `edgefx-mcp.cjs`. EDGEfx puts it in `%LOCALAPPDATA%\EDGEfx\server` each time it starts in VS Code, so the path stays the same for every version. Any MCP client runs it over stdio with Node 20 or later. It is not on npm.

The commands **Connect Claude Code** and **Connect Codex** run have this shape, with your own user folder:

```
claude mcp add --scope user edgefx -- "node" "C:\Users\<you>\AppData\Local\EDGEfx\server\edgefx-mcp.cjs"
codex mcp add edgefx -- "node" "C:\Users\<you>\AppData\Local\EDGEfx\server\edgefx-mcp.cjs"
```

Each of these can be given as an option or a variable. An option wins.

| Option | Variable | What it sets |
|---|---|---|
| `--project <folder or .cpmodproj>` | `EDGEFX_PROJECT` | Your project. By default, a project in the folder the server runs in. Each call can also name one |
| `--bridge <REDbridge.exe or its folder>` | `REDBRIDGE_EXE` | REDbridge. By default, REDcode's setting, then the newest copy REDnode, EDGEdeck or REDcode fetched, then one on the PATH |
| `--game <folder>` | `EDGEFX_GAME_PATH` | The game. By default, REDcode's or EDGEdeck's setting, then Steam's libraries |
| | `OPENAI_API_KEY` | The key for pictures from words, in place of REDcode's **Keys** |

The server keeps its own files in `%LOCALAPPDATA%\EDGEfx\mcp`. It shares the Desk (`%LOCALAPPDATA%\EDGEfx\desk`) and the pictures made from words with EDGEfx in VS Code.

## Tested

| What | How | Result |
|---|---|---|
| Every tool, over stdio, with the real REDbridge and game files | By script | Pass. `fx_play` was called with no game, and said so |
| Find, describe, clone, play and stop with Claude Code, in the game | The owner's run, 2026-12-19 | Pass |
| `fx_create` from words, then played, with Claude Code | The owner's run, 2026-12-19 | Pass |
| `fx_picture` with a picture made before, then played, with Claude Code | The owner's run, 2026-12-20 | Pass |
| `fx_picture` drawn from words | By script, with a stand-in for OpenAI | Not tried by hand |
| `fx_add`, `fx_change` and `fx_check` | By script | The hand steps did not ask for them by name |
| VS Code's own agents | | Not tried |

The tests in full are in [Tests](testing.html), under "Assistants (MCP)". The `fx_picture` request is step 3 of "Before the first release: three small ones".
