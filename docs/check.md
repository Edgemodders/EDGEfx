---
title: Check what the game plays
---

# Check what the game plays

An effect can look right in your editor and play differently in the game. **Check the Packed Copy** tells you whether that is happening, for which settings, and why. On a file of your own, **Fix** writes what the editor shows into the copy the game plays.

A check or a fix does not need the game. It needs only REDcode, which all of EDGEfx needs.

![Check the Packed Copy's report beside the page of lib_fire_medium: the game plays what the editor shows, for all 7 emitters](assets/shots/check-agrees.webp)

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

The report opens beside the page, in a tab named **Check:** and the file's name. The next check takes over the same tab.

## What the report shows

From the top down:

| Part | What it says |
|---|---|
| The first line | The answer in short: "The game plays what the editor shows, for all 7 emitters", or "The game does not play what the editor shows, for 1 of 2 emitters" |
| **Fix** | Only on a file of your own, and only when something differs that Fix can write. See below |
| **Copy the Report** | Copies the whole report as Markdown, to pass on to a mod team or paste in a bug report |
| A heading for each emitter with something to report | A table: **Setting**, **In the editor**, **In the game**. The value in the game is in bold: it is the one you see when it plays. What cannot be put as two values, such as a module on in one and off in the other, is listed under the table |
| **Why** and **What to do** | Only when something differs. What to do depends on whose file it is |
| **Every emitter** | A table of all of them: the emitter, its particle system, its format version, and what the game plays for it |
| **Not checked** | Particle systems the effect plays from files of their own. Check those files too |
| The last line | Which version of EDGEfx checked it, and the date |

### What the report says of each emitter

| In the game it | Means |
|---|---|
| **plays what the editor shows** | The two are the same, byte for byte |
| **plays what the editor shows, but for rounding** | They differ only in the last bits of a number. Nothing to do |
| **plays other values** | They differ. The report lists each setting, with both values |
| **may play what the editor shows: an older format EDGEfx cannot read exactly** | An older format (1, 2, 3 or 5) that EDGEfx cannot read exactly, or a difference in a byte whose meaning EDGEfx does not know |
| **not checked** | It has a module or a value EDGEfx cannot pack yet (such as DepthCollision or VectorFieldAttractor), or its packed copy is missing |

When some emitters could not be told for sure, and none differs, the first line says for how many of them the game plays what the editor shows, then how many "could not be told for sure: see below".

## What to do

| | Do |
|---|---|
| It is your file, and you changed those values in an editor | Press **Fix**, on the report. It writes what the editor shows into the game's copy and saves the file |
| It is your file, and you did not change them | It was copied from the game like this and plays as the game's own does. Leave it, or press **Fix** to have the game play the values the editor shows |
| It is one of the game's own files | Nothing is broken. To change it, clone it to the Desk, check the copy, and press **Fix** there |

A file of your own is one on your Desk, in a project, in the Library, or picked from disk with **Check an Effect File...**. Fix saves that file in place, so keep a copy first if you want the old one. EDGEfx never changes a file in the game's folder: there, **Fix** says to clone the effect to the Desk and fix the copy.

After **Fix**, a notification says what changed, and the report is drawn again, so you can see whether it now agrees. An emitter Fix could not change is named in the notification, with the reason.

**Fix cannot do one kind yet:** a whole module that is on in one and off in the other. The report names the emitter, under **What to do**. In your editor, set that module as the game has it, or start again from a fresh clone.

## Try it: one that agrees, one that does not, and a fix

These come from EDGEfx's hand tests. Examples 2 and 3 passed in the owner's own run on 2026-12-20 ([the report, and Fix](testing.html#the-report-and-fix)). Examples 1 and 4 passed by script, in EDGEweb's nightly run of 2026-12-19 ([Check the packed copy](testing.html#check-the-packed-copy)). Try them in this order. You need REDcode, and not the game.

### 1. An effect that agrees

| | Do | You should see |
|---|---|---|
| 1 | In Effects, **Find an Effect**, type `lib fire medium`, and open `lib_fire_medium` | Its page |
| 2 | Press **Check the Packed Copy** | The report beside the page: "The game plays what the editor shows, for all 7 emitters", and a table of the seven |

That is the picture at the top of this page.

### 2. One of the game's own that does not

| | Do | You should see |
|---|---|---|
| 1 | In Effects, **Find an Effect**, type `q113 fake shoots` | `q113_fake_shoots` |
| 2 | Right-click it, **Check the Packed Copy** | "The game does not play what the editor shows, for 1 of 2 emitters" |
| 3 | Read the table under **trails_fake** | **Life time**: 0.4 to 0.7 s in the editor, 0.5 to 1 s in the game |
| 4 | Read **What to do** | "Nothing is broken." It is the game's own file, so there is no **Fix** button |

This is one of the files the game shipped with two that differ. In the game, its trails live 0.5 to 1 s, whatever an editor shows.

### 3. Fix a copy of it

| | Do | You should see |
|---|---|---|
| 1 | Right-click `q113_fake_shoots`, **Clone to the Desk...**, and type `Shoots` for its name | **Shoots** on the Desk, and its page |
| 2 | Press **Check the Packed Copy** on its page | The same report, now with a **Fix** button |
| 3 | Press **Fix** | A notification, and the report again: "The game plays what the editor shows, for all 2 emitters" |

![The report for a copy of q113_fake_shoots: the game does not play what the editor shows, for 1 of 2 emitters, with Life time in the editor and in the game, Why, What to do, and the Fix button](assets/shots/check-differs.webp)

![The same report after Fix: the game plays what the editor shows, for all 2 emitters](assets/shots/check-fixed.webp)

The packed copy in **Shoots** now says 0.4 to 0.7 s, as the editor shows, so its trails should live that long in the game. That is unverified: nobody has played the fixed copy in the game to see it. It follows from the game playing only the packed copy, which was seen in the game for size only.

### 4. A file from somewhere else

| | Do | You should see |
|---|---|---|
| 1 | In the Effects view's `...` menu, **Check an Effect File...** | A window to pick a `.effect` or `.particle` file |
| 2 | Pick one on disk, such as one in a REDcode project, or one you changed in WolvenKit | Its report, named after the file |

This one passed by script, in EDGEweb's nightly run of 2026-12-19, on a Desk copy picked from disk. If a change you made in WolvenKit does not show in the game, this is the check to run. **Fix** then writes your change into the copy the game plays. That a file fixed this way then shows the change in the game is unverified.

## With an assistant

EDGEfx's [MCP server](assistants.html) can do the same for an assistant such as Claude Code. `fx_check` checks a game effect or a file on disk and gives the report. `fx_change` with the change `fix` fixes a file of your own, and asks you first. EDGEfx's smoke tests, run by script, find, read and fix a copy of `q113_fake_shoots`. A check or a fix through an assistant has not been tried by hand.

## How far to trust it

EDGEfx packs each emitter's modules again, as the game's files do, and compares the result with the packed copy. Over the game's own files (game 2.51, all 10,011 effect and particle files, 44,804 emitters):

| | Emitters |
|---|---|
| The same, byte for byte | 27,332 |
| The same but for rounding | 15,317 |
| May be the same | 1,759 |
| Different | 372 |
| Not checked | 24 |

The 372 are all in the game's own files. That the game plays the packed copy, and not the modules, was seen in the game for size only. **Fix**, tried on all 372 (2026-12-20, in memory, by script), made 283 agree, left the other 89 as they were, each with the reason, and got none wrong. For the numbers on your own game, `tools/probes/check-all.mjs` and `tools/probes/fix-check.mjs` in EDGEfx's repository run the same over your game files (they need Node 24 and REDbridge). How the packed copy is laid out is in [the packed format](packed-format.html).

## See also

- [Change an effect](change.html): every change EDGEfx makes goes into both, so a copy changed in EDGEfx agrees.
- [The Desk, Project and Library](desk-library.html): where your own copies live.
- [Play in the game](play.html): see what the game plays, with **Play Live**.
