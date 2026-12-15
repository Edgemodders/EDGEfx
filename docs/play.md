---
title: Play in the game
---

# Play in the game

**Play in the Game**, on an effect's page and beside its name in the Effects view, plays the effect in front of V in the running game. It changes no file: the game plays its own effect.

## Set it up, once

EDGEfx comes with a small app for [REDnode](https://edgemodders.github.io/REDnode/), in its `rednode` folder. It has no window. It needs REDnode 0.78.1 or later and Codeware.

1. Press **Play in the Game**. While the app is not there, EDGEfx says so: press **Copy the App's Folder**.
2. In the game, open REDnode's Settings panel (**F10**, the **REDNODE** tab, the gear) and switch **Developer mode** on. Paste the folder under **Development folders** and press **Enter**.
3. In the Mod Manager, switch **EDGEfx** on.
4. Press **Play in the Game** again. The first time, REDnode asks in the game, in its **Editor request** window: press **Allow**. It asks again after the game is restarted.

The folder's name holds EDGEfx's version, so add the new one after an update. EDGEfx tells you when the app in the game is too old.

## What it does

| | |
|---|---|
| Where | In front of V, where V looks when you press. **Metres ahead of V** on the page changes how far |
| An effect that loops | Plays until you press **Stop**, play another, or load a save |
| An effect that ends | Starts again a second after its end, at most 40 times, until you press **Stop** |
| A beam | Points 2 m up |

## Good to know

- Some effects need something a bare spot does not give: a character, a car, a weapon, or a wall for a decal. They show little or nothing here.
- Effects on the whole screen may cover REDnode's windows too. **Stop** is in VS Code.
- The call goes through REDnode's editor channel: this PC only, with a token REDnode makes new each run.
