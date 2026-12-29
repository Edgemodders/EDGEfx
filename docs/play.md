---
title: Play in the game
---

# Play in the game

**Play Live** plays an effect in the running game, with no restart. It can be one of the game's effects, or a copy of your own (**Try in Game**). **Play This**, on each emitter of a page, plays that one part of the effect alone, so you can see what it adds; the effect's lights and sounds still play with it. Neither button changes the effect.

![A copy of your own, My Blue Fire, playing in the game: "Stop My Blue Fire" is in the status bar at the bottom, and Stop shows beside lib_fire_medium in the Effects view](assets/shots/play-controls.webp)

## What you need

| | |
|---|---|
| The game | Cyberpunk 2077 running, with a save loaded |
| [REDnode](https://edgemodders.github.io/REDnode/) | 0.78.1 or later. It comes with REDswap, which swaps archives into the running game |
| Codeware | 1.14 or later |
| EDGEfx's app for REDnode | A small app with no window. **Install App** puts it in the game: see below |
| REDcode | The one EDGEfx needs anyway. Your own copies are packed by it. **Game Tab** needs REDcode 0.10.20 or later |

## Set it up, once

1. Start the game and load a save.
2. In VS Code, open one of the game's effects and press **Play Live**. While the app is not in the game, EDGEfx says "EDGEfx's small app for REDnode is not running in the game", with **Install App** and **How to Play Live**.
3. Press **Install App**. It asks first: press **Install App** again. Two small files go in the game's `red4ext\plugins\REDnode\apps\edgefx`. The game can stay open: REDnode starts the app by itself.
4. Press **Play Live** again. The first time, REDnode asks in the game, in its **Editor request** window: press **Allow**. It asks again after each restart of the game.
5. For your own copies and for **Play This**: in REDnode's Mod Manager (**F10**, the **REDNODE** tab, then **Mod Manager**), allow **EDGEfx** to swap archives. This is the app's archives permission. Without it, the game plays only its own effects.

![The notice "EDGEfx's small app for REDnode is not running in the game", with the buttons Install App and How to Play Live](assets/shots/install-app.webp)

**Install App** is also in the **...** menu at the top of the Effects view, as **Install App in the Game...**.

### Update App, and removing the app

- When a new EDGEfx needs a newer app, **Play Live** says so and offers **Update App**. It asks first, as **Install App** does.
- If EDGEdeck or another mod manager put the app in the game, EDGEfx leaves it alone: update it there.
- If REDnode is not in the game's folder, EDGEfx says so and changes nothing. Install REDnode first.
- To remove the app, delete its folder, `red4ext\plugins\REDnode\apps\edgefx`.

**For REDnode developers:** the app is also in `%LOCALAPPDATA%\EDGEfx\rednode`, kept up to date by each EDGEfx. You can add that folder to REDnode's **Development folders** (**F10**, the gear in the launcher's settings, with **Developer mode** on). That copy then runs in place of the installed one, so take it out again when you want the installed app.

## The buttons

On an effect's page, at the top:

| Button | What it does |
|---|---|
| **Play Live** | Plays the effect in the game. While it plays, the status bar says **Stop** and its name |
| **Stop** | Stops what plays |
| **Game Tab** | Runs the game in a tab beside the page. Shown only when your REDcode can: see [Game Tab](#game-tab) |
| **Where** | **In front of V** (the default) or **Where V looks** |
| **Metres ahead of V** | 2, 4, 8, 12 or 20, for **In front of V** |

In the side bar, the play button sits beside each effect in the Effects view, and beside each effect on the Desk, in the Project and in the Library, when you point at it. Their right-click menus have **Play Live** and **Stop What Plays in the Game** too.

Below the page's buttons a line says what happened, such as where the effect plays and how far away.

## Where it plays

| Where | |
|---|---|
| **In front of V** | As far ahead as **Metres ahead of V** says. It starts at 4 m, or 12 m for an explosion. Fire, smoke, water and explosions play near the ground; others at about chest height |
| **Where V looks** | On the wall or floor where a line from the camera meets the world, up to 40 m away. When it meets nothing, the effect plays in the air 40 m away. The page says how far, and how many degrees up or down V looks |

## How long it plays

| The effect | |
|---|---|
| One that loops ("loops" beside its name) | Plays until you press **Stop**, play another, or load a save |
| One that ends by itself | Starts again about a second after its end (every 2 s at the least, every 30 s at the most), up to 40 times, until you press **Stop** |
| A beam | Points 2 m up |

Only one effect plays at a time. Playing another takes the place of the one before.

## Stop it

While something plays, **Stop** is:

- in the status bar at the bottom of VS Code, with the effect's name, such as **Stop My Blue Fire**;
- beside each effect's row, in each view, when you point at it;
- at the top of each view, as **Stop What Plays in the Game**;
- on the effect's page.

## Try in Game and Play This

A copy of your own, on the Desk, in a project or in the Library, is in none of the game's archives. So **Play Live** first packs it into EDGEfx's own archive, `edgefx_try.archive`. EDGEfx's app swaps that into the running game through REDswap, which puts it in the game's `archive\pc\mod`, then plays it. The first time, EDGEfx tells you so in a notice.

**Play This** does the same with a copy of the effect in which every other emitter makes no particles. Only particles are silenced: the rest of the effect, such as its light, is left as it is. It shows only on effects with more than one emitter. It changes nothing in the effect or on your Desk: **Play Live** plays all of it again.

| | |
|---|---|
| Its game path | `edgefx\try\playing.effect` for whatever you try, its particle systems renamed beside it. So it never replaces a mod's file or the game's |
| The archive | Holds only the effect tried last. Each try takes the place of the one before. It stays in `archive\pc\mod` until you delete it, and does nothing but hold that one effect |
| It needs | EDGEfx's app allowed to swap archives, REDnode with REDswap, and a REDcode that can pack |

## Game Tab

**Game Tab**, beside **Play Live** and **Stop**, runs the game in a VS Code tab next to the effect's page. You see the effect play without leaving VS Code. It is REDcode's **Run Game in Tab**, so it needs REDcode 0.10.20 or later, on Windows. EDGEfx shows the button only when your REDcode says it can. The same thing is an icon at the top of the Desk, **Run Game in a Tab**.

![An effect's page with the Game Tab button beside Play Live and Stop](assets/shots/game-tab-button.webp)

1. With the game closed, open an effect's page and press **Game Tab**. The game starts in a tab beside the page. This takes a minute or more.
2. Load a save. To go back to VS Code from the game, press the release key the tab names (**Ctrl+Alt+Backspace** unless you changed it).
3. Press **Play Live**. The effect plays in the tab, with its page still in view.

If the game already runs, **Game Tab** puts it in the tab. A game that already runs comes in front of VS Code by itself. Only one VS Code window's tab can hold the game: in a second window, the tab says so and starts nothing. The tab's own settings are REDcode's: **Game View: Resolution** (the game's size in the tab) and **Game View: Release Key**.

**With an older REDcode:** set the game's own **Video** settings to **Windowed**, and put its window beside VS Code. **Play Live** works the same.

## If it does not play

EDGEfx says why on the page, and mostly in a notice too. Most notices have **How to Play Live**, which opens this page.

| It says | What to do |
|---|---|
| Start Cyberpunk 2077 with REDnode and load a save | The game is not running, or REDnode is not in it |
| REDnode ... is running; EDGEfx needs 0.70.0 or later. Update REDnode | Update REDnode, to 0.78.1 or later: EDGEfx's app needs that |
| The game is still starting | Load a save, then press **Play Live** again |
| EDGEfx's small app for REDnode is not running in the game | Press **Install App**. If the app is already there, switch **EDGEfx** on in REDnode's Mod Manager |
| EDGEfx's app in the game is ... this EDGEfx needs ... | Press **Update App** |
| The game said no | EDGEfx's request was denied in REDnode's **Editor request** window. REDnode asks again after a restart of the game |
| The one before is still on its way to the game (on the page only) | Wait a moment: one effect goes to the game at a time |
| The game could not play it: ... | The rest of the line is what went wrong, such as "The game did not answer in time". Press **Play Live** again |

If a copy of your own does not play, look in REDnode's Mod Manager whether **EDGEfx** may swap archives.

## Try these

These are steps the owner ran in the game, and passed. Each needs the setup above.

**A fire in front of V**

1. Find `lib fire medium` and open `lib_fire_medium`.
2. Press **Play Live**. A fire burns about 4 m in front of V.
3. Press **Stop**. The fire is gone.
4. Set **Metres ahead of V** to 8 and press **Play Live** again. The fire is farther away.
5. Press the play button beside another effect in the list. It takes the fire's place.

**One that ends by itself**

1. Find an effect without "loops" beside its name, such as `dest_paper_document` (under Breaking things).
2. Press **Play Live**. It plays again and again until you press **Stop**.

**On the wall where V looks**

1. Stand V near a wall. Open `lib_fire_medium`.
2. Set **Where** to **Where V looks**, look up at the wall, and press **Play Live**. The fire burns on the wall. The page says how far away it is, and how many degrees up V looks.

**One part alone**

1. Set **Where** back to **In front of V**.
2. On `lib_fire_medium`'s page, press **Play This** on the second emitter, **heat**. The page says only heat plays. The flames are gone; only shimmering air or nothing is left, with the light on the ground.

**Your own copy**

1. On `lib_fire_medium`'s page press **Clone to the Desk**, and give the copy a name.
2. Press the play button on its row on the Desk. Your whole copy burns, as the game's own did.
3. Press **Stop** in the status bar. The fire is gone.
4. On your copy's page press **Colour...**, pick a colour, then **Save and Play**. The new colour shows in the game. See [Change an effect](change.html).

**Without leaving VS Code** (REDcode 0.10.20 or later)

1. With the game closed, open a copy of your own from the Desk, press **Game Tab** on its page, and load a save in the tab.
2. Go back to VS Code with the tab's release key, and press **Play Live**. The effect plays in the tab.
3. Press **Colour...**, pick a colour, then **Save and Play**. The new colour shows, without leaving VS Code.

More to try: [Things to try](examples.html).

## Good to know

- Some effects are made for something a bare spot does not give: a character, a car, a weapon, or a wall for a decal. They may show little or nothing here.
- Effects on the whole screen may cover REDnode's windows too. **Stop** is in VS Code.
- The call goes through REDnode's editor channel: this PC only, with a token REDnode makes new each run.
- An assistant can play effects too, with the tool `fx_play`: see [Assistants](assistants.html).
