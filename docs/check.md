---
title: Check the packed copy
---

# Check the packed copy

Each emitter of an effect keeps its settings twice: the readable modules that editors such as WolvenKit show, and a **packed copy** in its render data. **The game plays the packed copy.** A change made to the modules alone does not show in the game ([the test](testing.html#p-f-play-and-p-p-the-probe-in-the-game)). So when an effect does not do in the game what its settings say, the first thing to look at is whether the two copies agree.

## How

| From | Do |
|---|---|
| An effect's page | **Check the Packed Copy**, beside Copy the Path |
| A row in Effects, Desk, Project or Library | Right-click, **Check the Packed Copy** |
| Any `.effect` or `.particle` file on disk | **Check an Effect File...** in the Effects view's `...` menu, or the Command Palette |

EDGEfx packs each emitter's modules again, as the game's files do, and compares the result with the packed copy in the file. It opens a report beside the page. **Copy the Report** copies it as Markdown, to pass on.

## What the report says

| For an emitter | Means |
|---|---|
| **Agrees, byte for byte** | The packed copy is what the modules say |
| **Agrees, but for the last bits of some numbers** | The same, but for rounding |
| **Disagrees** | The game plays other values than the modules show. The report names each: the module, and both values, as "Life time: the readable side says 0.3 to 0.4; the packed copy says 0.348" |
| **Differs, but may agree** | An older format version (1, 2, 3 or 5) that EDGEfx cannot write exactly, or a setting it does not know the meaning of |
| **Not checked** | A module EDGEfx cannot pack yet (DepthCollision, VectorFieldAttractor) |

A particle system in a file of its own, which the effect plays, is listed at the end: check that file too.

## How far to trust it

Over the game's own files (game 2.51, all 10,011 effect and particle files, 44,804 emitters), on 2026-12-18:

| Said | Emitters |
|---|---|
| Agrees, byte for byte | 27,332 |
| Agrees, but for rounding | 15,317 |
| Differs, but may agree | 1,759 |
| Disagrees | 372 |
| Not checked | 24 |

The 372 are the game's own files disagreeing with themselves, most often about turbulence, size by distance and the distance a level of detail switches at. Which copy the game plays for each of them was seen in the game for size only. Run `tools/probes/check-all.mjs` for the numbers on your own game.
