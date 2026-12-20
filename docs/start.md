---
title: Getting started
---

# Getting started

This page takes you from nothing to an effect of your own in the game. You find the game's medium fire, read what it plays, make a copy called **My Blue Fire**, turn it blue, play it in front of V, and put it in your mod. Nothing on this page costs money.

Every step below passed in a test, listed at the end. The steps in the game were the owner's own runs. The pictures are of VS Code. The game's own textures are blanked in them, so a picture area may look empty.

## What you need

| | |
|---|---|
| VS Code | 1.90 or later |
| REDcode for Cyberpunk 2077 | Reads the game's files. VS Code installs it with EDGEfx |
| Cyberpunk 2077 on PC | EDGEfx was tested on game 2.51 |
| To play effects in the game | [REDnode](https://edgemodders.github.io/REDnode/) 0.78.1 or later, with REDswap, which comes with REDnode, and Codeware 1.14 or later. EDGEfx's small app for REDnode comes with EDGEfx: **Install App** puts it in the game (step 5) |
| To put an effect in a mod | A REDcode project |
| Only for pictures drawn from words | An OpenAI key of your own. Not needed on this page ([what it costs](create.html#what-a-picture-from-words-costs)) |

## 1. Install EDGEfx

1. In VS Code, open the Extensions view (Ctrl+Shift+X).
2. Search for **EDGEfx** and press **Install**. It is on the VS Code Marketplace and on Open VSX. Either one installs REDcode with it, and keeps both up to date.

Not a game mod: install it in VS Code, not with Vortex or a mod manager. The same file is on Nexus Mods, for **Install from VSIX...** in the Extensions view's `...` menu.

## 2. The first start

EDGEfx reads the game's files through REDcode, so REDcode has to know where the game is. Click REDcode's icon in the bar at the side first. REDcode looks for the game and offers to download REDbridge, the program that reads the game's files, and the .NET 10 runtime if it is missing. Say yes. If REDcode cannot find the game, EDGEfx says: "REDcode does not know where Cyberpunk 2077 is." Open REDcode's side bar and pick the game folder there (**REDcode: Set Game Folder**).

Then click EDGEfx's icon in the bar at the side, a burst of sparks. The first time, a notification says "EDGEfx reads the game's effects, once", and counts them. It takes about 20 seconds. After that the list is kept and opens at once. It is read again by itself after a game update. To read it again by hand, use **Read the Game's Effects Again** in the Effects view's `...` menu.

![EDGEfx's side bar: Create, Desk, Project, Library, and the game's 4,382 effects by kind](assets/shots/effects-list.webp)

The side bar, from the top:

| View | What is in it |
|---|---|
| **Create** | Makes a new effect. Closed in the picture: click its name to open it ([Create a new effect](create.html)) |
| **Desk** | The effects you are working on |
| **Project** | The effects in the project open in REDcode |
| **Library** | Effects you keep for good, in the folder every EDGE tool shares |
| **Effects** | The game's 4,382 effects, by kind: Explosions 195, Muzzle flashes 192, and on down |

## 3. Find an effect and read its page

1. In the Effects view, press the magnifying glass, **Find an Effect**.
2. Type `lib fire medium` and press Enter. Only the effects with every word stay.

   ![The Find an Effect box with "lib fire medium" typed](assets/shots/find.webp)

3. Click **lib_fire_medium**, under Fire. Its page opens.

![The page of the game's lib_fire_medium: Play Live, Stop, Where, its summary, its buttons, the timeline and the emitters](assets/shots/effect-page.webp)

What the page shows:

| | |
|---|---|
| On top | Its kind, where it belongs ("The game's effect library"), its path in the game's files, and **Play Live**, **Stop**, **Where** and **Metres ahead of V**. You use these in step 5 |
| The summary | What it plays, in one sentence |
| The buttons | **Clone to the Desk**, **Check the Packed Copy**, **Copy the Path**, **Open in REDcode** |
| **Timeline** | What plays when. This fire has a light and particles |
| **Emitters** | Each part of the effect, in plain words, with its facts. This fire has 7. Its first, fire_3, is drawn from a sheet of 8 by 8 pictures. **Play This** plays one part alone in the game |

Words you will meet: an **emitter** makes one kind of particle, such as the flames or the smoke. A **picture sheet** is one texture with many small pictures in rows, played one after another.

You can try **Check the Packed Copy** here. It says whether the game plays what an editor shows. For this fire it does, for all 7 emitters. More in [Check what the game plays](check.html).

![Check the Packed Copy beside the page: "The game plays what the editor shows, for all 7 emitters"](assets/shots/check-agrees.webp)

## 4. Make a copy and turn it blue

The game's own effects are never changed. You change a copy of your own.

1. On the page, press **Clone to the Desk**. (Or point at the effect in the list and press the plus.)
2. Type a name for your copy, `My Blue Fire`, and press Enter.

   ![The box that asks for the copy's name, with "My Blue Fire" typed](assets/shots/clone-name.webp)

   **My Blue Fire** is on the Desk, and its page opens. It has **Change...** and **Colour...** where the game's had **Clone to the Desk**, and **Picture...** on each emitter.

3. Press **Colour...**. (Or **Change...**, then **Colour, on a wheel**.)

   ![The Change... list: Bigger or smaller, More or fewer, Live longer or shorter, Faster or slower, Colour on a wheel](assets/shots/change-menu.webp)

4. Press the blue one of the nine small colour squares. Or drag on the wheel, or type a colour such as `#3080ff` in **As a number**.
5. Leave **For** at every part that has a colour, and the light.
6. Press **Save**. (**Save and Play** saves it and plays it in the game at once. You set that up next.)

![The colour wheel on My Blue Fire's page: the wheel, Brightness, the number, nine colours, which parts, Save and Play, Save, Cancel](assets/shots/colour-wheel.webp)

A message says how many emitters changed, and the page opens again. Good to know:

- Fire, sparks and lightning take their colour from heat. So the game turns their colour as near as it can to the one you pick. Brightness and paleness stay their own, and they cannot be made white or grey.
- The effect's light takes the colour too, so the ground around the fire turns blue as well.
- In this fire, 6 of the 7 emitters and the light take the colour. The seventh is left as it is.

The other changes are in **Change...**: bigger or smaller, more or fewer, live longer or shorter, faster or slower. Each asks "how many times": 2 is twice, 0.5 half. More in [Change an effect](change.html).

## 5. See it in the game: Play Live

**Play Live** plays an effect in the running game, in front of V, with no restart. It needs EDGEfx's small app for REDnode. You set it up once.

1. Start the game with REDnode, and load a save. Put V somewhere open.
2. In VS Code, open the game's **lib_fire_medium** again and press **Play Live**. The first time, EDGEfx says its app is not running in the game.

   ![The notification "EDGEfx's small app for REDnode is not running in the game", with Install App and How to Play Live](assets/shots/install-app.webp)

3. Press **Install App**, then **Install App** again in the question. Two small files go in the game's `red4ext\plugins\REDnode\apps\edgefx`. They play effects when you press **Play Live**, and do nothing else. The game can stay open. To remove the app later, delete that folder.
4. Press **Play Live** again. The first time, REDnode asks in the game, in its **Editor request** window. Press **Allow**. It asks again each time the game is restarted.
5. The fire burns about 4 m in front of V. Press **Stop** on the page to end it.
6. Your own copies need one more permission, once. In the game, open REDnode's Mod Manager (**F10**, the **REDNODE** tab, then **Mod Manager**) and allow **EDGEfx** to swap archives. **Play This** needs it too.
7. Open **My Blue Fire** from the Desk and press **Play Live**. Your blue fire burns in front of V.

![My Blue Fire playing: Play Live lit on its page, and "Stop My Blue Fire" in the status bar](assets/shots/play-controls.webp)

While it plays, **Stop** is on the page, in the status bar at the bottom of VS Code ("Stop My Blue Fire"), beside the effect on its row, and at the top of each view. An effect that loops plays until you press **Stop**, play another effect, or load a save. One that ends by itself starts again a second after its end, at most 40 times, until you press **Stop**.

How a copy gets into the game: it is in no archive of the game's. So **Play Live** packs it into EDGEfx's own small archive, `edgefx_try.archive`, puts that in the game's `archive\pc\mod` and swaps it into the running game. The archive holds only the effect you tried last. It never replaces a mod's file or the game's. The first time, EDGEfx says so in a message.

From now on, **Save and Play** on the colour wheel saves a new colour and plays it in one press.

| Setting on the page | What it does |
|---|---|
| **Where**: **In front of V** | The default. As far as **Metres ahead of V** says: 2, 4, 8, 12 or 20 |
| **Where**: **Where V looks** | On the wall or floor V looks at, up to 40 m away. The page says how far, and how many degrees up or down V looks |
| **Play This**, on an emitter | Plays that one part alone, so you see what it adds. It changes nothing in the effect |

### See it without leaving VS Code

With REDcode 0.10.20 or later, **Game Tab** shows beside **Play Live** and **Stop**. It runs the game in a tab next to the effect's page, so you see the effect without alt+tab. With an older REDcode the button is not there. Then set the game's own **Video** settings to **Windowed**, and put its window beside VS Code.

![An effect's page with Game Tab beside Play Live and Stop](assets/shots/game-tab-button.webp)

1. Close the game. Open an effect's page and press **Game Tab**. The game starts in a tab beside the page.
2. Load a save. Go back to VS Code with the release key the tab names, and press **Play Live**. The effect plays in the tab, with its page still in view.

More in [Play in the game](play.html).

## 6. Put it in your mod: Add to Project

1. Open or make a project in REDcode. Without one, the Project view says "No REDcode project is open".
2. On the Desk, point at **My Blue Fire** and press **Add to Project**.
3. A message says where it went, such as `smoke_mod\fx\my_blue_fire.effect` for a mod called Smoke Mod. Press **Show in REDcode** to see the file in REDcode's own Project view.

![The Desk, the Project view of a project, and the Library view with My Blue Fire v2](assets/shots/desk-project-library.webp)

In the project your effect gets a path under your mod's name, so two mods never ship the same path. Pack and install the project with REDcode as any other mod.

Two other ways to use it:

| | |
|---|---|
| **Replace the Game's Own in the Project...** | Right-click it on the Desk. It goes in the project at the path of the game's effect it was copied from, `lib_fire_medium`. With the mod installed, the game plays yours everywhere it played that one. The Project view marks it "in place of the game's own" |
| **Add to Library** | Keeps it for good in the EDGE Library, for any project. A later **Add to Library** raises its version, and a project that took an older one shows **Refresh from Library** |

More in [The Desk, the Project and the Library](desk-library.html).

## When Play Live does not play

EDGEfx says why in a notification. What to do:

| It says | Do |
|---|---|
| "REDcode does not know where Cyberpunk 2077 is" | Open REDcode's side bar and pick the game folder |
| "Start Cyberpunk 2077 with REDnode and load a save" | The game is not running with REDnode. Start it, load a save, and press **Play Live** again |
| "The game is still starting" | Load a save, then press **Play Live** again |
| "EDGEfx's small app for REDnode is not running in the game" | Press **Install App**. If the app is there already, switch **EDGEfx** on in REDnode's Mod Manager (**F10**) |
| An older app, with **Update App** | Press **Update App**. If EDGEdeck or another mod manager put the app in the game, update it there |
| "The game said no" | **Editor request** was denied in the game. REDnode asks again after the game is restarted |
| "...EDGEfx needs ... or later. Update REDnode." | Update REDnode. EDGEfx's app needs 0.78.1 or later |
| "The one before is still on its way to the game" | Wait a moment: one effect goes to the game at a time |

Some effects need something a bare spot does not give, such as a character, a car, a weapon, or a wall for a decal. They show little or nothing in front of V.

## Where to go next

| | |
|---|---|
| [Things to try](examples.html) | More to try, from the tests the owner ran |
| [Create a new effect](create.html) | From a plain start, from one of the game's fires, smoke or sparks, or from a description |
| [Another picture](picture.html) | Another picture sheet for an emitter: the game's, an image of your own, or one drawn from words |
| [Change an effect](change.html) | Every change, and **Recolour as a Group...** for many effects at once |
| [Check what the game plays](check.html) | Whether the game plays what an editor shows, and **Fix** |
| [Assistants (MCP)](assistants.html) | EDGEfx's tools for AI assistants such as Claude Code |

## Tested

Each step on this page passed in one of these tests. Some steps in VS Code were run by script, with their looks judged by the owner; the rest, and every step in the game, were the owner's own runs. They were run on different builds before 0.1.0, not as one walk-through.

| Steps | Test |
|---|---|
| 2, 3 and Play Live on the game's fire | [X1: find, read and play](testing.html#x1-find-read-and-play) |
| 3, Check the Packed Copy | [Check the packed copy](testing.html#check-the-packed-copy) |
| 4 and 6, the copy, Add to Project and the Library | [The Desk, Project and Library views](testing.html#the-desk-project-and-library-views) |
| 4, the colour wheel | [The colour wheel, a new name and the report](testing.html#the-colour-wheel-a-new-name-and-the-report) and [The light, and the Blackwall's colours](testing.html#the-light-and-the-blackwalls-colours), where a fire went blue with its light |
| 5, Install App | [Install App](testing.html#install-app) |
| 5, a copy of your own | [Try in Game, Solo and Where V looks](testing.html#try-in-game-solo-and-where-v-looks) |
| 5, Game Tab | [Game Tab](testing.html#game-tab), with a REDcode built from its source |
| 6, in place of the game's own | [Where a group goes, and folders on the Desk](testing.html#where-a-group-goes-and-folders-on-the-desk) in VS Code, and [The game's own, replaced: muzzle flashes](testing.html#the-games-own-replaced-muzzle-flashes) in the game |
