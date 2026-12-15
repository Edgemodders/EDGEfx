---
title: Design
---

# EDGEfx: design

Draft 1, 2026-12-15, written by the EDGEweb session from a talk with the owner that day. Status: **a draft for the owner to read. Nothing here is agreed yet except what "The owner's direction" quotes.** Nothing is built. The owner made the repo the same day.

## The owner's direction

From the owner, 2026-12-15:

- "The second tool is called EDGEfx and is specifically an effects editor."
- "REDbridge is currently adopting many features from the NCWE tool and I see that effects are part of that. So having a dedicated effects editor makes a lot of sense."
- "It would include AI integrations for prompting any effects bitmaps, sprites or other things that effects carry with them."
- Both particle effects in the world and screen effects matter. "Start with particle effects in the world."

## What an effect is in the game

Read from the game's own type descriptions through REDcode on 2026-12-15 (game 2.51). Top level only: the particle modules were not read yet.

| File | Type | Holds |
|---|---|---|
| `.effect` | `worldEffect` | A small timeline: a `length`, a root group of tracks, a list of events on them, loops, and named input parameters. One effect plays particle systems, lights, decals, sounds and more at set times |
| `.particle` | `CParticleSystem` | A list of emitters, a prewarming time, hide distances and a rendering plane (scene, background, weapon) |
| An emitter | `CParticleEmitter` | A name, a list of modules (what makes the particles appear, move, change size and colour), a material, a drawer (a billboard by default), a maximum count, loops, wind influence, masks (inside a car, inside an interior, above or under water), levels of detail |
| The picture | A material (`.mi` or `.mt`) with ordinary textures (`.xbm`) | Often a sheet of frames played in turn (not checked on a real file yet) |

- The game keeps a shared library under `base\fx\_library\` and quest effects under `base\fx\quest\` and `ep1\fx\quest\`. A search for "explosion" alone finds 307 files.
- **Ink is not part of this.** Ink is the game's UI system; its atlases are for HUD and menu art. (The owner asked whether effects use ink maps.)
- How an effect is started is from general modding knowledge, **not checked**: a world node in a sector for an effect that is part of a place, an effect list on an entity that game code starts by name, and quest or scene events.

## What EDGEfx is

A VS Code extension for making and changing effects, with the running game as its preview.

| Tool | Owns | Does not own |
|---|---|---|
| **EDGEfx** | The effect and its particle systems: the timeline, the emitters and their modules, the picture sheet's layout, trying it in the game | Materials and textures as such |
| **EDGEmat** | The emitter's material and textures, and making a texture from words or a picture | The effect |
| **EDGEwave** | A sound an effect plays | |
| **REDcode** | The project, packing, the 3D view | |
| **REDbridge** | Reading and writing `.effect` and `.particle` | |
| **REDnode** | Playing an effect in the running game and swapping a changed archive in | |
| **EDGEdirector, EDGEbuilder, EDGEhack, EDGEfab** | Users of effects: on a timeline, placed in a scene, on a quickhack, on a weapon or prop | |

## The preview is the game

Drawing particles in VS Code so that they look like the game's would mean writing the game's particle simulation and shaders again, and it would never match. So:

| Where | Shows |
|---|---|
| **The game, through REDnode** | The real effect. Try in Game plays it at a spot in front of V; change a value and it plays again. This is the preview that counts |
| **The editor** | The structure: the timeline, the emitters as rows, each module's numbers and curves, the picture sheet with its frames |
| **Later, perhaps** | A rough sketch of an emitter in REDcode's 3D view (count, direction, size over life), labelled as a sketch |

This makes two probes the first work, before any editor:

| Probe | Question | Passes when |
|---|---|---|
| **P-F Files** | Can REDbridge read a `.effect` and a `.particle` and write them back with nothing lost, and change one value? | Ten game effects of different kinds go to JSON and back and the game plays them the same; one with a changed colour plays changed |
| **P-P Play** | Can REDnode play an effect from a mod's archive at a place, stop it, and play it again after the archive is swapped, with no restart? | A cloned game effect in a test mod plays in front of V, is changed, swapped in with `archives.reload`, and plays changed |

P-P's answer decides the tool's feel: seconds from a change to seeing it, or a game restart each time. If it is a restart, the editor sketch matters more and moves up.

## The first slice: change a game effect

Agreed in outline with the owner (2026-12-15): start from the game's effects, in the world.

| Step | What the modder does | What EDGEfx does |
|---|---|---|
| 1 | Finds an effect by name or by words ("sparks", "smoke from a pipe") | Lists the game's effects, with what each plays |
| 2 | **Clone and Modify** | Copies the effect and its particle systems into the project under new names, so the game's own files are not replaced |
| 3 | Changes it in plain terms: colour, size, how many, how long, how fast | Finds the modules that hold those and changes them; the raw numbers stay reachable |
| 4 | Changes the picture: picks another sheet, or asks for one in words | Sends the request to EDGEmat (below); sets the sheet on the emitter's material |
| 5 | **Try in Game** | Packs, swaps the archive in, plays it in front of V |
| 6 | **Add to Project** or **Add to Library** | Writes the files into the open REDcode project; in the Library an effect is an asset item (kind `effect`, to be agreed with EDGEbuilder, which keeps the Library's rules) |

It follows the other tools' pattern (EDGEhack's Clone and Modify, EDGEfab's Desk): a Desk for work in hand, the Library for keeping, a project for a mod.

After that slice, in an order to agree: a new effect from nothing; an emitter added to an effect; putting an effect to use (handing it to EDGEbuilder to place in a scene, to EDGEdirector for a timeline, to EDGEhack for a quickhack); then screen effects.

## AI in EDGEfx

| Use | How | Cost |
|---|---|---|
| **A picture sheet from words** ("a puff of grey smoke, 8 frames") | Through EDGEmat's texture making, with a new output shape: frames in a grid, transparent background, the same puff changing from frame to frame. EDGEfx gives the grid; EDGEmat makes and imports the texture | The image service's price per picture; the modder's own key, asked before each spend, as in EDGEmat |
| **An effect from words** ("make these sparks blue and twice as wide") | An assistant with EDGEfx's MCP tools: find, describe, clone, change a value, try in game | The assistant's own |
| **Describe an effect** | EDGEfx reads the file and says in plain words what it plays and when | None |

Frames that read as one motion are the hard part of a sheet from words. A probe with the image service decides whether it is one picture of a grid, or frame by frame from a first picture. **Not tried.**

## Screen effects, later

The owner wants them too, after particles in the world. They are a different kind of thing in the game (overlays and glitches on the whole picture, as quickhacks and cyberware show). What files hold them was **not read yet**. They get their own section and their own probe when the first slice works.

## The GPL border

NCWE is GPL and its source is read only by the owner's dedicated REDbridge session. EDGEfx is MIT.

| Allowed | Not allowed |
|---|---|
| Plain facts about the game's formats, asked of REDbridge's session ("which modules does an emitter have, and what does each number mean") | How NCWE's effect editor is built, its code, its layout, its names for things |
| REDbridge's own methods, called over its protocol | Any text or code copied from NCWE into this repo |

The design above is written from the game's files and from the other EDGE tools, not from NCWE.

## Phases

| Phase | Delivers | Needs first | Ends with |
|---|---|---|---|
| **X0** | The extension skeleton, the two probes' results written up | The owner's agreement | P-F and P-P answered |
| **X1 Read** | Find a game effect, see its timeline and emitters, described in plain words | P-F | Any game effect opened and understood without WolvenKit |
| **X2 Change** | Clone and Modify, the plain-terms changes, Try in Game, Add to Project | P-P; REDbridge writing both files | A blue version of a game spark effect, playing in the game from a packed mod |
| **X3 Pictures** | Another sheet picked; a sheet from words through EDGEmat | EDGEmat's sheet output | A smoke effect with a made sheet, in the game |
| **X4 New** | An effect from nothing; emitters added and removed | X2 | |
| **X5 Use** | Hand an effect to EDGEbuilder, EDGEdirector, EDGEhack | Each tool's own request | |
| **X6 Screen effects** | To design | Its probe | |
| **Beside these** | An MCP server (find, describe, clone, change, try) | X2 | |

## What it needs from the other repos

Each becomes a `request` issue once the owner agrees. None is filed.

| Repo | Need |
|---|---|
| REDbridge | P-F: round-trip of `.effect` and `.particle`; later, methods to list an effect's tracks and an emitter's modules in plain shapes, and to change them |
| REDnode | P-P: play an effect at a place from a path, stop it; whether a swapped archive's effect plays without a restart |
| EDGEmat | A frame sheet as an output of its texture making; the emitter's material opened in EDGEmat from EDGEfx |
| REDcode | The Project view convention; packing; perhaps the 3D view for a sketch later |
| EDGEbuilder | An `effect` kind in the Library's shared rules; later, placing an effect in a scene |
| EDGEweb | A dashboard entry (code `FX`), then a card, a platform section and a wiki section at the first release |

## Open, for the owner

| Question | Recommendation |
|---|---|
| May the two probes run first, as work for REDbridge's and REDnode's sessions, before any editor is built? | Yes: they decide the design's shape |
| Does EDGEmat make the picture sheets, or does EDGEfx call the image service itself? | EDGEmat: one place for keys, spending questions and texture import |
| Is a Desk wanted, as EDGEfab and EDGEhack have? | Yes |
| Which effects first for the plain-terms changes? | Sparks, smoke, fire and steam from `base\fx\_library\`: the ones a scene builder reaches for |
