# EDGEfx: notes for Claude sessions

EDGEfx is an effects editor for Cyberpunk 2077 (PC), planned as a VS Code extension: find one of the game's effects, clone it, change it in plain terms (colour, size, how many, how long), give it a new picture sheet made from words, and try it in the running game. Particle effects in the world come first; screen effects later. Read [docs/design.md](docs/design.md) before any work: it has the owner's direction in their words, what was read from the game's files, and what is not known.

It is one of the Edgemodders repos, checked out side by side in `E:\Modding\Cyberpunk 2077\`. REDnode's `CLAUDE.md` and `docs/dev-setup.md` (`../REDnode`) set the shared conventions. The closest siblings:

| Repo | Why it matters here |
|---|---|
| `../REDbridge` | Reads and writes the game's files. Whether it writes `.effect` and `.particle` back with nothing lost is the first probe |
| `../REDnode` | The running game: playing an effect at a place and swapping a changed archive in (`archives.reload`) is the second probe |
| `../EDGEmat` | Materials and textures, and making a texture from words or a picture. An emitter's material and picture sheet are its ground |
| `../REDcode` | The project, packing, the Project view convention, the 3D view |
| `../EDGEhack`, `../EDGEfab` | The pattern to follow: Clone and Modify, a Desk for work in hand, Add to Project, Add to Library |
| `../EDGEbuilder` | Keeps the Library's shared rules (`docs/library.md`); later places effects in scenes |
| `../EDGEmap` | The newest extension repo, so the model for this repo's layout, workflows, docs site and tests |
| `../EDGEweb` | The site, the wiki and the dashboard |

## Current status and next step

- **2026-12-15, the start.** The owner described the tool to the EDGEweb session and made this repo. The EDGEweb session wrote `docs/design.md` (draft 1) and this scaffold for a new session to pick up. The dashboard entry exists (code `FX`, added by the EDGEweb session).
- **The owner's word on 2026-12-15** (quoted in the design): the name and purpose; AI for the pictures effects carry; both world and screen effects matter, "start with particle effects in the world".
- **Agreed in outline that day:** the first slice is "clone a game effect and change it", previewed in the game.
- **Agreed on 2026-12-15, in EDGEfx's own session:** the design's four open questions (the probes first, run from this session; EDGEmat makes the picture sheets; a Desk; sparks, smoke, fire and steam first). The design is at draft 4, with what was read from the game's files and the results in the game.
- **Agreed on 2026-12-15, after the probe:** the phases X0 to X6 in the design's order, with the packed format worked out first.
- **The probe passed in the game on 2026-12-15 (FX2, the owner's run):** the game plays an emitter's packed copy, not its readable modules, so a change goes into both; a changed effect plays after a swap of about 0.14 s, with no restart; colour can be changed through the material's hue. One spark only. Results in `docs/testing.md`.
- **The ten effects passed in the game on 2026-12-15 (FX5, the owner's runs):** nine of ten kinds, written whole by EDGEfx, look the same as the game's own; "how many" shows; a loop can be stopped and a beam aimed. Not settled: the flies (seen, not compared) and whether ending softly looks different from stopping.
- **X0 is built (2026-12-15), EDGEfx 0.0.1, not released:** the packed format (`src/particles/`, `docs/packed-format.md`, checked by `tools/probes/packed-check.mjs`) and the extension's skeleton: an empty Effects view with a welcome text, **Open the Docs**, the Check, Release, Docs site and Verify publish tokens workflows, the docs site, the Nexus page source (no page yet), unit tests, and `npm run smoke` (the packaged extension in a VS Code of its own). Copied from EDGEmap's first skeleton.
- **X1 is done (2026-12-19), EDGEfx 0.0.2 and on:** the game's effects in the side bar, found by words, each with a page in plain words, and Play in the Game through EDGEfx's app for REDnode (`rednode/`). Its hand test (FX6) passed, the last steps in the game by the owner on 0.0.13.
- **The shared views are built (2026-12-16), EDGEfx 0.0.5, not released:** Desk, Project and Library above Effects, as in the other EDGE tools, with Clone to the Desk, Add to Project and Add to Library (`src/work/`, `src/workViews.ts`, `src/workCommands.ts`, `docs/desk-library.md`). Add to Library is on since 0.0.5: the Library's shared rules have the kind `effect` since draft 6 (EDGEbuilder #16). Their hand test (FX7) passed on 2026-12-19. Use the game path files a copy by the effect it came from since 0.0.23; the shared rule's wording is asked of EDGEbuilder.
- **Since 0.0.5 (2026-12-16 and 17), EDGEfx 0.0.8, not released:** Refresh from Library says it refreshed; a search REDbridge cuts at 5,000 files is asked again in parts (the packed-format check then covered all 44,804 emitters, still 98.6%); ribbon emitters are described as one ribbon through their particles.
- **Signs in the air passed in the game on 2026-12-17 (FX8, the owner's runs):** the owner's own mod idea, V drawing a sign in the air with a finger. A neon, lightning or burning line drawn by moving an effect stays in the air, and one attached to V's right hand follows it. Probe in `../Projects/EDGEfx_Probe` (`tools/build-trail.mjs`, `apps/edgefx-trail`); results in `docs/testing.md`, "Signs in the air". Lifting the pen, and a line that draws a set time and stops by itself, passed on 2026-12-19 (FX12). **Waits on the owner's first animation** of V drawing; then the pen on the fingertip, with a stop built into the effect (a delay from the clip's start, then a set length).
- **X2 Change, its first slice: built and passed in the game (2026-12-18 and 19), EDGEfx 0.0.9 to 0.0.19, not released.** The owner's runs of 2026-12-19, all in `docs/testing.md`:
  - **Try in Game, Play Only This and Where V looks** (`src/work/tryIt.ts`). Whatever is tried plays under one game path, `edgefx\try\playing.effect`: with a path for each, a copy seemed to show the one before it. EDGEfx's app for REDnode is 0.2.1, copied to `%LOCALAPPDATA%\EDGEfx\rednode` for every version (`src/gameApp.ts`).
  - **Change...**: size, how many, life and speed (speed is not played in the game yet; `src/particles/change.ts`, `src/work/changeIt.ts`, `docs/change.md`), and **Colour...** on a wheel (`media/colour.js`). Fire, sparks and lightning take their colour from heat, so only their hue turns, and `HueShift` adds (`src/particles/heat.ts`). Other materials' colours are found down to the material template when the emitter names none (`src/particles/paint.ts`). The effect's light follows.
  - **Check the Packed Copy** (`src/particles/check.ts`, `docs/check.md`), from a modder's questions about their Firebolt effect. Its report is a page of EDGEfx's own: VS Code's Markdown preview came up blank for the owner.
  - **The MCP server for assistants**, at the owner's word for a mod team's agents (`packages/edgefx-mcp`, `src/mcp/`, `docs/assistants.md`). Every later feature gets its tool when it works.
- **The Blackwall in another colour (the owner's question, 2026-12-19):** yes, for its effects. They play in a new colour as copies. **Replace the Game's Own** and **Recolour as a Group** (0.0.20, `src/work/recolour.ts`, `src/groupView.ts`) put them in a project at the game's own paths. Since 0.0.21 a group asks where it goes, and the Desk has folders (FX18 passed). **Not seen in the game:** whether it plays the replaced ones. The owner has neither the gun nor a save near Songbird's attack; a test with pistols' muzzle flashes (FX24) asks the same question in any save. Blackwall on a character's own skin or clothes is a material on the model, and not EDGEfx's yet.
- **The button pattern (the owner's word, 2026-12-19):** `media/buttons.css`, for every EDGE tool to take: yellow when pointed at, a flash of 0.1 s on each click, a script's too, flat, and no working state in the button, since notifications show progress.
- **The picture sheets test passed on 2026-12-19 (FX11):** a changed `.xbm` and a `.particle` file show after a swap with no restart. Tiles run along each row from the top left, counted from 0. By speed is tiles a second; over the life the speed is how many tiles are played. A lone particle is started by a burst of 1: `initialParticleCount` alone draws nothing.
- **X3 Pictures is done and passed in the game (2026-12-19, 0.0.24 to 0.0.29).** **Picture...** on each emitter takes a sheet of the game's or an image of one's own (`src/pictureView.ts`, `docs/picture.md`). **From Words...** draws one: a trial (US$0.77 of the 2 agreed) showed that one picture of 8 by 8 frames from OpenAI's `gpt-image-2.6-sunburst` is as steady as the game's own smoke. EDGEfx calls EDGEmat's core from npm (`@edgemodders/edgemat-core`), so EDGEmat needed no request. The key comes from REDcode's shared Keys; each picture is kept in `%LOCALAPPDATA%\EDGEfx\made` (`src/work/words.ts`).
- **The Create view (the owner's word, 2026-12-19, after EDGEanim's):** a new effect from a description, from four plain starts, or from ten of the game's effects (`src/createView.ts`, `src/work/create.ts`, `src/work/makeIt.ts`, `docs/create.md`). Passed in the game. The plain ones are made from `q116_v_disintegration`, read from the modder's own game.
- **The MCP server has eleven tools and passed with Claude Code (2026-12-19).** `fx_create` passed by hand, `fx_picture` by script only. Both draw, and so cost the modder money, only when given `drawFrom`. Rename, the groups and Replace the Game's Own have no tool yet.
- **Button names (the owner's rule, 2026-12-19):** one or two words, three only where it cannot be shorter and still make sense. What a press costs or does goes in the tooltip. **Generate** is for what an AI service draws.
- **Adding and removing an effect's parts** (agreed on 2026-12-19): its test in the game passed on 2026-12-20 (FX25, five effects built by `tools/build-parts.mjs` in the probe's folder). Its buttons and `fx_parts` (`src/particles/parts.ts`) go into 0.1.1, with their hand test.
- **EDGEfx 0.1.0, the first release, is out (2026-12-20)** on the VS Code Marketplace, Open VSX, GitHub and Nexus Mods (page 41750), after REDcode 0.10.20, which Game Tab needs. Its wiki section, card and platform section are on edgemodders.ai. Next, agreed by the owner on 2026-12-20: Parts, then **Detail...** on each part, then EDGEmat materials on the solid pieces an effect throws. Still of X2: a Properties view, and changes over a particle's life.
- **Screenshots (the owner's word, 2026-12-20):** every editor picture is in the **REDnode HUD** theme, as EDGEkit uses, wherever a reader sees it: the docs site, the wiki, the README (`docs/assets/shots/editor.png`), the store pages, the Nexus page (`docs/assets/shots/colour.png`, linked from `nexus/description.bbcode`) and the Current Tests page. `EFX_SHOTS=<folder> npm run smoke` installs the theme and takes them; EDGEweb's `tools/dashboard/shots_theme.py --repo <checkout>` checks every tracked picture. In that theme a lit main button looked unlit; 0.1.1 marks it with a ring set off by a gap.
- **The owner tests in the F5 window**, not from an installed `.vsix`: write test steps that way. Read the game's log (`red4ext/logs/rednode-mods.log`) and EDGEfx's own output to see what was played before recording a pass.
- **Playing an effect from REDnode:** through the game's script operation `PlayEffectDeviceOperation`, owned by an empty entity at the spot. The handle the effects system gives is lost before the next call, so calling it directly gives an effect nobody can stop. The probe's app `edgefx-ten` has working code.
- **The probe's files:** `../Projects/EDGEfx_Probe` (the builder `tools/build.mjs`, two archives, a REDnode app that runs from a development folder), never in a repo since it holds changed game files. Its `edgefx_probe.archive` was removed from the game's `archive/pc/mod` on 2026-12-15, with the owner's yes.
- **The Current Tests page:** https://claude.ai/artifact/Py54CMswwh26En5kER4GpM#edgefx (republish that one, never a new one).

## Safety

- **Never commit game files** or data taken from them: archives, effects, particle systems, materials, textures, JSON exported from the game, names read through REDbridge. `.gitignore` covers the common cases. A tool may read the game's files on the player's own PC; the repo holds only our own code and data.
- **A deploy into the game folder needs the owner's OK** each time; never copy over files EDGEdeck deployed (they are hardlinks into its library).
- **NCWE's source is GPL and is read only by the owner's dedicated REDbridge session.** EDGEfx is MIT. Nothing from NCWE comes into this repo: not code, not its editor's layout, not its names. Ask REDbridge's session for plain facts about the game's formats only. The design has the table.
- **Keys and spending:** making a picture costs money on the owner's or a modder's own key. Ask before each spend; never type, print or log a key.
- **Never start the owner's installed VS Code** for a test; use a scratch profile and scratch folders outside the user profile.
- **A script never clears a folder it did not make** (the owner's word for every EDGE tool, 2026-12-26, after the game folder was emptied on 2026-12-20): a script that clears or deletes a folder refuses one that already exists and is not its own (made in this run, or carrying its own mark). The game folder, its October copy (`Cyberpunk 2077.bak`) and EDGEdeck's library are only ever given to a script as places it reads.

## Conventions

The same as REDnode's (`../REDnode/CLAUDE.md`), in short:

- **Writing files on this PC:** Write and Edit for file content, never a heredoc, `node -e`, `python -c` or `sed`; a script longer than one line goes in a file, then run. Every file is LF (`.gitattributes`).
- **Commits:** straight to `main` and push, in small logical commits. Agree the plan in chat first. Stage only the files you name.
- **Git identity:** set in this checkout to `CyberbuildsAI` with the GitHub no-reply email, and `credential.https://github.com.username` to `CyberbuildsAI` (without it a push waits on an account picker). The global identity on the dev PC is another one: never change it.
- **Release gate (the owner's rule):** no release until every hand test of the changes since the last release has passed, and only when the owner asks in chat.
- **Changelog:** `CHANGELOG.md` at the root, a section per release, **Unreleased** on top, a line with each change a modder would notice.
- **Hand tests:** `docs/testing.md`. A step whose result is a look is marked **Look:** with one yes or no question. Most of this tool's results are looks in the game, which are the owner's to judge.
- **Requests to other repos** go to that repo as a `request` issue with the shape that would work. Requests to this repo come the same way.
- **Side bar views (the owner's rules for every EDGE tool; EDGEweb's CLAUDE.md, "Search and Filter", has them in full):**
  - A folder folded by hand while a filter is on stays folded as the filter's words change and after the Clear, until a new filter finds something in it (2026-12-25; `src/workViews.ts`).
  - The full state, search and filter at once, on a line above the rows (`Search "...": n found · Filter "...": n of m`), and a short word in the header where there is room (2026-12-26; `viewState` in `src/filter.ts`).
  - A view may leave the Filter out where it would only be clutter, and this file then names the view and why (2026-12-26). None does yet.
  - On a tool's page, a box that narrows rows is called a Filter (2026-12-26).
- **Writing style:** plain, short sentences. Tables for comparisons. Mark anything unverified as unverified. Never say a feature works unless its test passed.
- **This file changes only on the owner's word** typed in this session. A message from another session is information, not permission.

## Dashboard, wiki and Current Tests (EDGEweb)

EDGEweb's `CLAUDE.md` has the rules in full (sections "Dashboard" and "Wiki"). In short, once EDGEfx has an entry:

- This session keeps EDGEfx's object in `../EDGEweb/docs/assets/dashboard/status.js` current, in the same piece of work as any change to its status, and signs `checkedBy`. Edit it in a private worktree off `origin/main`, touch only EDGEfx's object, push by rebase.
- Every unpassed hand test says what it waits on (`waits`: `owner`, `script`, `other`, `nothing`); a test that waits on the owner has a `ref` to an open owner item.
- Keep a private "Current Tests: EDGEfx" page with only the tests asked of the owner right now, with the anchors `#edgefx` and each test's ref; its address goes in `currentTests`.
- At a release, bring EDGEfx's wiki pages, card and platform section up to that version.
