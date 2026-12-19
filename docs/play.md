---
title: Play in the game
---

# Play in the game

**Play in the Game**, on an effect's page and beside its name in a view, plays the effect in the running game: one of the game's, or a copy of your own (**Try in Game**). **Play Only This**, on each emitter of a page, plays that part of the effect alone, so you can see what it adds. It changes nothing in the effect.

## Set it up, once

EDGEfx comes with a small app for [REDnode](https://edgemodders.github.io/REDnode/), which it puts in `%LOCALAPPDATA%\EDGEfx\rednode`. It has no window. It needs REDnode 0.78.1 or later and Codeware.

1. Press **Play in the Game**. While the app is not there, EDGEfx says so: press **Copy the App's Folder**.
2. In the game, open REDnode's Settings panel (**F10**, the **REDNODE** tab, the gear) and switch **Developer mode** on. Paste the folder under **Development folders** and press **Enter**.
3. In the Mod Manager, switch **EDGEfx** on, and allow it to swap archives (it asks for that permission: copies of your own and **Play Only This** use it).
4. Press **Play in the Game** again. The first time, REDnode asks in the game, in its **Editor request** window: press **Allow**. It asks again after the game is restarted.

The folder is the same for every version of EDGEfx, which keeps the app in it up to date. EDGEfx tells you when the app in the game is too old.

## Stop it

While something plays, **Stop** is in the status bar at the bottom of VS Code, with the effect's name. It is also beside each effect when you point at it, at the top of each view, and on the effect's page.

## What it does

| | |
|---|---|
| Where | **In front of V** (the default), as far as **Metres ahead of V** says. Or **Where V looks**: on the wall or floor a line from the camera meets, up to 40 m, or 40 m away when it meets nothing. The page says which, how far, and how many degrees up or down V looks |
| An effect that loops | Plays until you press **Stop**, play another, or load a save |
| An effect that ends | Starts again a second after its end, at most 40 times, until you press **Stop** |
| A beam | Points 2 m up |

## Try in Game and Play Only This

A copy of your own, on the Desk, in a project or in the Library, is in no archive of the game's. So **Play in the Game** first packs it into EDGEfx's own archive, `edgefx_try.archive`, which EDGEfx's app puts in the game's `archive/pc/mod` and swaps into the running game, then plays it. **Play Only This** does the same with a copy of the effect whose other emitters make no particles. The effect's lights, sounds and decals still play.

| | |
|---|---|
| Its game path | `edgefx\try\playing.effect` for whatever you try, its particle systems renamed beside it, so it never replaces a mod's file or the game's |
| The archive | Holds only the effect tried last. Each try takes the place of the one before. It stays in `archive/pc/mod` until you delete it; it does nothing but hold that one effect |
| It needs | EDGEfx's app 0.2.0 or later, allowed to swap archives, and REDnode with REDswap |

## Good to know

- Some effects need something a bare spot does not give: a character, a car, a weapon, or a wall for a decal. They show little or nothing here.
- Effects on the whole screen may cover REDnode's windows too. **Stop** is in VS Code.
- The call goes through REDnode's editor channel: this PC only, with a token REDnode makes new each run.
