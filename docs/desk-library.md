---
title: The Desk, the Project and the Library
---

# The Desk, the Project and the Library

EDGEfx's side bar has the three views every EDGE tool has. **Create** is above them, and the game's effects are below them.

| View | What is in it | Who sees it |
|---|---|---|
| [**Desk**](#the-desk) | The effects you are working on | EDGEfx alone |
| [**Project**](#the-project) | The effect files of the project open in REDcode | Every tool, each with its own kinds of file |
| [**Library**](#the-library) | Finished effects you keep for good | Every EDGE tool |
| **Effects** | The game's own effects, to find, read, play and clone | EDGEfx |

The game's own files are never changed. Everything you change is a copy: on the Desk, in a project or in the Library. A copy in any of the three can be [changed](change.html), given [another picture](picture.html), [checked](check.html) and [played in the game](play.html).

![The Desk, the Project view and the Library view, one above the other](assets/shots/desk-project-library.webp)

*Above: the Desk; the Project view of a test project, with effects marked "in place of the game's own" and `my_blue_fire` marked "newer in the Library (v2)"; and the Library view with **My Blue Fire** at version 2.*

## How an effect moves

| From | To | Button |
|---|---|---|
| The game's effects | The Desk | **Clone to the Desk** |
| Create | The Desk | **Generate** or **Create** ([Create a new effect](create.html)) |
| The Desk | A project, under your mod's own name | **Add to Project** |
| The Desk or the Library | A project, at the path of the game's effect it was copied from | **Replace the Game's Own in the Project...** |
| The Desk or a project | The Library | **Add to Library** |
| The Library | A project | **Add to Project** |
| The Library | The Desk | **Copy to the Desk** |
| The Library, newer | A project that took an older version | **Refresh from Library** |

Each of these is a copy. The Desk, a project and the Library each keep their own, so removing one never removes the others.

## The Desk

### Clone an effect

**Clone to the Desk** copies one of the game's effects under a name of your own. It is in three places:

- the plus beside an effect in the **Effects** view,
- the plus on the Desk's title, which asks which of the game's effects,
- a button on the effect's page.

A box asks for the copy's name. It offers the effect's own name with "copy" after it. Type your own and press Enter.

![The box asking for the copy's name, with "My Blue Fire" typed](assets/shots/clone-name.webp)

The copy goes on the Desk and its page opens. Where the game's effect had **Clone to the Desk**, your copy has **Change...**, and **Colour...** when it has a colour to change. The copy is the whole effect, every emitter and its light. Its particle systems get new names beside it, so the game never mixes up yours and its own.

A name needs at least one letter from A to Z or a digit: the file's name comes from them. Two effects in the same place on the Desk cannot have the same name.

### On an effect on the Desk

A click opens its page. Point at it for the buttons on its row. Right-click it for the rest.

| Button | What it does |
|---|---|
| **Play Live** | Plays it in the running game. **Stop** shows beside it while it plays ([Play it in the game](play.html)) |
| **Change...** | Bigger or smaller, more or fewer, longer or shorter, faster or slower, or its colour ([Change an effect](change.html)) |
| **Add to Project** | Copies it into the project open in REDcode, under your mod's own name ([below](#where-an-effect-goes-in-a-project)) |
| **Replace the Game's Own in the Project...** | Puts it in the open project at the path of the game's effect it was copied from ([below](#replace-the-games-own)) |
| **Add to Library** | Keeps it in the EDGE Library, for any project ([below](#the-library)) |
| **Rename...** (F2) | Gives it another name. Its file and its path in the game's files follow. Copies already in a project or the Library keep their own names |
| **Duplicate...** | Makes another copy on the Desk, under another name |
| **Move to Folder...** | Puts it in a folder on the Desk: a new one, one that is there, or **No folder** |
| **Recolour as a Group...** | One colour for it and other effects at once ([Recolour as a Group](change.html#recolour-as-a-group)) |
| **Check the Packed Copy** | Says whether the game plays what the editor shows ([Check the packed copy](check.html)) |
| **Open in REDcode** | Opens the file in REDcode's editor |
| **Remove from the Desk...** | Asks, then moves it to the Recycle Bin. A project or the Library keeps its own copy |

Several rows can be picked at once with Ctrl or Shift. **Move to Folder...**, **Replace the Game's Own in the Project...**, **Recolour as a Group...** and **Remove from the Desk...** then take all of them, with one question.

An effect's row says which of the game's effects it came from, such as "from lib_fire_medium".

### Folders

Folders keep effects together on the Desk, such as a group in one colour. They are one deep: a folder holds effects, not other folders. A folder's row says how many effects it has.

![The Desk with the folder "Recoloured green", which holds 4 effects of a recoloured group](assets/shots/desk-folder.webp)

*Above: the folder **Recoloured green** on the Desk. The 4 beside its name is how many effects it holds.*

There are two ways to make one:

- **Move to Folder...**, then **New Folder...**, and type a name.
- [**Recolour as a Group...**](change.html#recolour-as-a-group): pick **On the Desk, in a folder**, and it offers a name such as "Recoloured green".

| On a folder | What it does |
|---|---|
| **Replace the Game's Own in the Project...** | Puts every effect in it into the open project, in place of the game's own, with one question |
| **Recolour as a Group...** | One colour for every effect in it, changed where they are |
| **Rename...** | Gives the folder another name. The effects in it keep their names and paths |
| **Remove from the Desk...** | Asks, then moves the folder and all of it to the Recycle Bin |

A folder goes by itself once it is empty.

### Where the Desk is

The Desk is the folder `%LOCALAPPDATA%\EDGEfx\desk`, and it lasts across restarts. The newest effect is on top, below the folders. Each effect is a folder of its own there, named `<name>.effect.asset` in small letters with `_` for spaces, such as `my_blue_fire.effect.asset`, with the effect and any pictures of its own inside.

On the Desk an effect's path in the game's files is `edgefx\<name>.effect`, or `edgefx\<folder>\<name>.effect` in a folder.

### The Desk's title

| Button | What it does |
|---|---|
| The funnel | **Filter...**: keeps the effects with every word, as typed, in their name, game path, the effect they came from, or their folder, and the folders that hold them. While a filter is on, the funnel is filled and a line above the rows says what it keeps, such as `Filter "badlands": 1 of 5`; a folder you fold then stays folded until a new filter finds something in it; **Clear the Filter** (the clear-all icon, as every Clear in the EDGE tools) takes it off. The **Project** and the **Library** have it too |
| The plus | **Clone to the Desk...**: asks which of the game's effects |
| **Run Game in a Tab** | Shows when your REDcode can run the game in a tab ([Play it in the game](play.html)) |
| **Stop What Plays in the Game** | Shows while something plays |
| The book | Opens this page, in a tab of the editor |
| **Connect an Assistant (MCP)...**, in the `...` menu | Lets an AI assistant work with your effects ([Assistants](assistants.html)) |

## The Project

The Project view shows the `.effect` and `.particle` files in the open REDcode project's `source/archive` folder, wherever they came from. It leaves out every other kind of file. The project's name is beside the view's title.

With no project open, it says so and has a link to REDcode's side bar. Open or make a project there.

| On a file | What it does |
|---|---|
| A click | Opens an effect's page. A particle system opens in REDcode |
| **Play Live** | Plays an effect in the running game |
| **Change...** | Changes the project's copy ([Change an effect](change.html)) |
| **Refresh from Library** | Shows when the Library has a newer version than the one the project took. Asks, then takes it. Changes made to it in the project since are lost |
| **Add to Library** | Keeps the project's version in the EDGE Library. An effect that came from there takes its place again, with a higher version, after asking |
| **Recolour as a Group...** | One colour for it and other effects at once |
| **Check the Packed Copy** | Says whether the game plays what the editor shows |
| **Reveal in File Explorer** | Shows the file in its folder |
| **Copy the Path** | Copies its path in the game's files |
| **Open in REDcode** | Opens the file in REDcode's editor |
| **Remove from Project...** | Asks, then moves it to the Recycle Bin, with pictures of its own beside it. The Desk and the Library keep their own copies |

Several rows can be picked at once with Ctrl or Shift. **Remove from Project...** and **Recolour as a Group...** then take all of them, with one question.

Each row says where the file is in the game's files. It also says:

| Word on the row | Means |
|---|---|
| particle system | A `.particle` file, not an effect |
| in place of the game's own | It is at one of the game's own paths: with the mod installed, the game plays it in place of its own |
| newer in the Library (v2) | The Library has version 2, and the project took an older one. **Refresh from Library** takes the newer one |

The Refresh button on the view's title reads the project again.

### Where an effect goes in a project

**Add to Project** gives the effect a path of the mod's own: `<mod name>\fx\<name>.effect`, in small letters with `_` for spaces, such as `smoke_mod\fx\my_blue_fire.effect`. One from a Desk folder has the folder's name between. The particle systems it carries are named after it. So two mods never ship the same path, where one would replace the other in the game.

A message says where it went, with **Show in REDcode**, which picks the file in REDcode's own Project view. If the project already has a file at that path, EDGEfx asks before it writes over it.

An effect from the Library whose path is not an `edgefx\` one keeps its path.

With no project open, **Add to Project** says so, with a button to open REDcode's side bar.

### Replace the Game's Own

**Replace the Game's Own in the Project...** puts your copy into the open project at the very path of the game's effect it was copied from. With the mod installed, the game plays yours everywhere it played that one.

- It asks first, and says if the project already has a file there.
- It works for an effect copied from one of the game's. One made from a plain start in Create has no game effect to replace.
- Two copies of the same game effect cannot go in its place at once. If both are picked, it stops and asks you to pick one.
- The particle systems inside get names of their own under `edgefx\own\`, since other effects of the game may carry the same ones under the old names.
- On a Desk folder, or on several rows picked at once, it puts in all of them, with one question.

The Project view marks each one "in place of the game's own".

[**Recolour as a Group...**](change.html#recolour-as-a-group) can also put a whole group of the game's effects in place of the game's own in one go: pick **In** *your project*, **in place of the game's own** when it asks where they go.

To pack the project and put it in the game, use REDcode as for any other mod.

## The Library

The EDGE Library is one folder of your own that every EDGE tool shares, for the work you keep: [The EDGE Library](https://edgemodders.ai/wiki/library.html) in the EDGE wiki. Effects in it have a version, which goes up each time one is replaced or changed.

### Add to Library

**Add to Library**, on an effect on the Desk or in a project, asks where:

1. **The first time any EDGE tool needs the Library:** where its folder goes. `Documents\EDGE Library` is offered, or **Choose a Folder...**. It cannot be inside the game's folder.
2. **Which of your folders in it.** The one used last comes first. **The Library's top folder** is there too, and **New Folder...** makes one. Type `Effects/Fire` for a folder inside a folder.
3. **In that folder**, or **Use the game path**. The game path puts it in the game's own folders under the one you picked, made if they are missing: those of the effect it was copied from, such as `base/fx/_library/fire`.

A message says where it went and its version: version 1 the first time.

An effect already in the Library is replaced where it is, after asking, and its version goes up. A project that took the older version then shows **newer in the Library** and **Refresh from Library** beside it.

| On an effect in the Library | What it does |
|---|---|
| A click | Opens its page |
| **Play Live** | Plays it in the running game |
| **Change...** | Changes the Library's copy, and raises its version |
| **Add to Project** | Copies it into the open project, and notes in the project's `source/library.json` where it came from and which version |
| **Replace the Game's Own in the Project...** | Puts it in the open project in place of the game's effect it was copied from |
| **Copy to the Desk** | Puts a copy on the Desk. If the Desk has one of it already, asks before it takes that one's place |
| **Check the Packed Copy** | Says whether the game plays what the editor shows |
| **Reveal in File Explorer** | Shows the file in its folder |
| **Remove from Library** | Asks, then moves it to the Recycle Bin. Projects that took it keep their copy |

The Library view shows your folders that hold effects, open, and each effect's version, such as `v2`. Effects other EDGE tools keep there are left out. Where the Library is, any EDGE tool may set: it is noted in `%APPDATA%\EDGE\library.json`, and the view follows it.

## Try it

These are steps from EDGEfx's own tests before the first release, made shorter. Each passed, by the owner's hand or by script ([Tests](testing.html)). You need VS Code with EDGEfx and REDcode, and a REDcode project for a test mod. The fourth needs the game.

### 1. Clone, rename, duplicate

1. In **Effects**, press the magnifying glass, **Search...**, type `lib fire medium` and press Enter. Point at `lib_fire_medium` and press the plus.
2. Type `Test Fire` and press Enter. **Test Fire** is on the Desk, and its page opens: "Fire · On the Desk", 7 emitters.
3. Right-click **Test Fire**, **Rename...** (or press F2), and type `Green Fire`. The Desk and its page say **Green Fire**.
4. Right-click it, **Duplicate...**, and press Enter. **Green Fire copy** is on top of the Desk.

### 2. Into a project and the Library, and back

1. Open your test project in REDcode. Its name shows beside **Project**.
2. On the Desk, point at **Green Fire** and press **Add to Project**. `green_fire` is in the Project view, under your mod's name, and a message gives its path. Press **Show in REDcode** in it to find the file there.
3. Press **Add to Project** again. EDGEfx asks whether to replace it. Press **Cancel**.
4. Point at **Green Fire** on the Desk and press **Add to Library**. The first time, pick where the Library goes. Pick a folder, then **In that folder**. **Green Fire** is in the Library view with `v1`.
5. In the Library view, point at **Green Fire** and press **Add to Project**. It goes to the same path as in step 2, so EDGEfx asks whether to replace that one: press **Replace**. The project's `source/library.json` now names it, with version 1.
6. Press **Add to Library** on the Desk's **Green Fire** again and say **Replace**. The Library has `v2`, and the Project view says "newer in the Library (v2)". Press **Refresh from Library** on that row to take it.
7. Remove it from the Library, the project and the Desk with the bin on each row. Each asks first, then it goes to the Recycle Bin.

### 3. A group in a folder, then in place of the game's own

1. In **Effects**, find `lib fire medium` (the magnifying glass, then Enter). Press the palette on top of the view, **Recolour All Found as a Group...**. A page lists the 4 effects found, all ticked.
2. Pick a colour and press **Recolour 4...** (the number is how many are ticked). It asks where the new ones go. Pick **On the Desk, in a folder** and keep the name it offers.
3. The folder opens on the Desk, and a message says what was made. Open one from the folder, change it, play it: it is an effect like any other.
4. Right-click the folder, **Replace the Game's Own in the Project...**. One question for all, then they are in the project, each marked "in place of the game's own".
5. In the Project view, pick several with Ctrl or Shift and press the bin on one. One question for all, then they are gone.

![The Recolour a group page in green: four of the game's fire effects ticked, three saying "6 of 7 emitters and its light" and one "4 of 5 emitters and its light"](assets/shots/recolour-group.webp)

*Above: the group after **Recolour 4...**, with the folder **Recoloured green** on the Desk. Each row says how many of its emitters, and whether its light, took the colour.*

### 4. Green muzzle flashes, in the game

This one puts the game's own pistol flashes in a mod, in green. It passed in the game on 2026-12-20.

1. In **Effects**, find `w pistol muzzle` and press the palette on top of the view. A page with 52 effects.
2. Pick green, press **Recolour 52...**, and choose your project, **in place of the game's own**. Each row says what was changed. The Project view has 44: the other 8 have no colour to change.
3. Pack and install the project with REDcode, and load a save.
4. Draw a pistol and fire it, somewhere dark if you can. The flash is green.
5. Take the mod out again when you are done.

## For assistants

An AI assistant connected to EDGEfx can do much of this too: `fx_desk` lists the Desk, the Library and a project; `fx_clone` copies one of the game's effects to the Desk; `fx_add` puts one in a project or the Library. See [Assistants](assistants.html).
