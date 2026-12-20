---
title: Check what the game plays
---

# Check what the game plays

An effect can look right in your editor and play differently in the game. **Check the Packed Copy** tells you whether that is happening, for which settings, and what to do about it.

## Why it happens

An effect file holds each setting twice:

| | Who reads it |
|---|---|
| The settings in the emitter's modules | Editors. WolvenKit and EDGEfx show these |
| The **packed copy**, in the emitter's render data | The game. It plays only this one ([the test](testing.html#p-f-play-and-p-p-the-probe-in-the-game)) |

They differ when a program changes the first and leaves the second as it was. Then your change is in the file, and the game does not show it. Everything EDGEfx changes goes into both. Some of the game's own files were also shipped with two that differ.

## How to check

| From | Do |
|---|---|
| An effect's page | **Check the Packed Copy** |
| A row in Effects, Desk, Project or Library | Right-click, **Check the Packed Copy** |
| Any `.effect` or `.particle` file on disk | **Check an Effect File...** in the Effects view's `...` menu, or the Command Palette |

The report opens beside the page. It shows each setting that differs, with the value in the editor and the value in the game. **Copy the Report** copies it as Markdown, to pass on.

## What to do

| | Do |
|---|---|
| It is your file, and you changed those values in an editor | Press **Fix**, on the report. It writes what the editor shows into the game's copy and saves the file |
| It is your file, and you did not change them | It was copied from the game like this and plays as the game's own does. Leave it, or press **Fix** to have the game play the values the editor shows |
| It is one of the game's own files | Nothing is broken. To change it, clone it to the Desk, check the copy, and press **Fix** there |

**Fix cannot do one kind yet:** a whole module that is on in one and off in the other. The report names the emitter. In your editor, set that module as the game has it, or start again from a fresh clone.

## What the report says of each emitter

| In the game it | Means |
|---|---|
| **plays what the editor shows** | The two are the same, or differ only by rounding |
| **plays other values** | They differ. The report lists each setting |
| **may play what the editor shows** | An older format (1, 2, 3 or 5) that EDGEfx cannot read exactly, or a setting whose meaning it does not know |
| **not checked** | It has a module EDGEfx cannot pack yet (DepthCollision, VectorFieldAttractor) |

A particle system in a file of its own, which the effect plays, is listed at the end: check that file too.

## How far to trust it

EDGEfx packs each emitter's modules again, as the game's files do, and compares the result with the packed copy. Over the game's own files (game 2.51, all 10,011 effect and particle files, 44,804 emitters):

| | Emitters |
|---|---|
| The same, byte for byte | 27,332 |
| The same but for rounding | 15,317 |
| May be the same | 1,759 |
| Different | 372 |
| Not checked | 24 |

The 372 are the game's own, most often about turbulence, size by distance and the distance a level of detail switches at. Which copy the game plays for each of these was seen in the game for size only. **Fix**, tried on all 372 (2026-12-20, in memory), made 283 agree, left the 89 with a whole module on one side only as they were, and got none wrong. Run `tools/probes/check-all.mjs` and `tools/probes/fix-check.mjs` for the numbers on your own game.
