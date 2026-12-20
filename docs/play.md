---
title: Play in the game
---

# Play in the game

**Play Live**, on an effect's page and beside its name in a view, plays the effect in the running game: one of the game's, or a copy of your own (**Try in Game**). **Play This**, on each emitter of a page, plays that part of the effect alone, so you can see what it adds. It changes nothing in the effect.

## Set it up, once

EDGEfx comes with a small app for [REDnode](https://edgemodders.github.io/REDnode/), which plays the effects there. It has no window. It needs REDnode 0.78.1 or later and Codeware.

1. Start the game and load a save. Press **Play Live**. While the app is not there, EDGEfx says so: press **Install App**, and again in the question that follows. Two small files go in the game's `red4ext\plugins\REDnode\apps\edgefx`. The game can stay open.
2. Press **Play Live** again. The first time, REDnode asks in the game, in its **Editor request** window: press **Allow**. It asks again after the game is restarted.
3. To play copies of your own, and for **Play This**: in REDnode's Mod Manager (**F10**), allow **EDGEfx** to swap archives.

When a new EDGEfx needs a newer app, it says so and offers **Update App**. If EDGEdeck or another mod manager put the app in the game, update it there. To remove the app, delete its folder.

**For REDnode developers:** the app is also in `%LOCALAPPDATA%\EDGEfx\rednode`, kept up to date, and can be added as a development folder. That copy runs in place of the installed one.

## See it without leaving VS Code

- **Game Tab**, beside **Play Live**, runs the game in a tab next to the effect's page. It is REDcode's **Run Game in Tab**, and shows only when your REDcode has it. Not yet in a released REDcode (0.10.19): update REDcode when it offers one.
- **With any REDcode:** set the game's own **Video** settings to **Windowed** and put its window beside VS Code. **Play Live** works the same.

## Stop it

While something plays, **Stop** is in the status bar at the bottom of VS Code, with the effect's name. It is also beside each effect when you point at it, at the top of each view, and on the effect's page.

## What it does

| | |
|---|---|
| Where | **In front of V** (the default), as far as **Metres ahead of V** says. Or **Where V looks**: on the wall or floor a line from the camera meets, up to 40 m, or 40 m away when it meets nothing. The page says which, how far, and how many degrees up or down V looks |
| An effect that loops | Plays until you press **Stop**, play another, or load a save |
| An effect that ends | Starts again a second after its end, at most 40 times, until you press **Stop** |
| A beam | Points 2 m up |

## Try in Game and Play This

A copy of your own, on the Desk, in a project or in the Library, is in no archive of the game's. So **Play Live** first packs it into EDGEfx's own archive, `edgefx_try.archive`, which EDGEfx's app puts in the game's `archive/pc/mod` and swaps into the running game, then plays it. **Play This** does the same with a copy of the effect whose other emitters make no particles. The effect's lights, sounds and decals still play.

| | |
|---|---|
| Its game path | `edgefx\try\playing.effect` for whatever you try, its particle systems renamed beside it, so it never replaces a mod's file or the game's |
| The archive | Holds only the effect tried last. Each try takes the place of the one before. It stays in `archive/pc/mod` until you delete it; it does nothing but hold that one effect |
| It needs | EDGEfx's app 0.2.0 or later, allowed to swap archives, and REDnode with REDswap |

## Good to know

- Some effects need something a bare spot does not give: a character, a car, a weapon, or a wall for a decal. They show little or nothing here.
- Effects on the whole screen may cover REDnode's windows too. **Stop** is in VS Code.
- The call goes through REDnode's editor channel: this PC only, with a token REDnode makes new each run.
