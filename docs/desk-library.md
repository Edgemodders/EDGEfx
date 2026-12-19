---
title: The Desk, the Project and the Library
---

# The Desk, the Project and the Library

EDGEfx's side bar has the three views every EDGE tool has, and the game's effects below them.

| View | What is in it | Who sees it |
|---|---|---|
| [**Desk**](#the-desk) | Effects you are working on | EDGEfx alone |
| [**Project**](#the-project) | The effect files of the project open in REDcode | Every tool, each its own kinds of file |
| [**Library**](#the-library) | Finished effects you keep for good | Every EDGE tool, in VS Code and in the game |
| **Effects** | The game's own effects, to find, read, play and clone | EDGEfx |

A copy can be [changed](change.html) and [played in the game](play.html) from any of the three.

## The Desk

**Clone to the Desk** makes a copy of a game effect, under a name of your own. It is the plus beside an effect in the Effects view and on the Desk's title, and a button on the effect's page. The game's own file is not touched, and your copy does not replace it.

| On an effect on the Desk | What it does |
|---|---|
| A click | Opens its page |
| **Add to Project** | Copies it into the project open in REDcode |
| **Add to Library** | Keeps it in the EDGE Library, for use in any project |
| **Replace the Game's Own in the Project...** | Puts it in the open project at the path of the game's effect it was copied from. With the mod installed, the game plays yours everywhere it played that one. The Project view marks it |
| **Move to Folder...** | Puts it in a folder on the Desk, a new one or one that is there |
| **Rename...** (F2) | Gives it another name. Its file and its game path follow. Copies in a project or the Library keep theirs |
| **Duplicate...** | Makes another copy on the Desk, under another name |
| **Open in REDcode** | Opens the file in REDcode's editor |
| **Remove from the Desk...** | Moves it to the Recycle Bin, after asking |

Folders keep effects together, such as a group in one colour. On a folder: **Replace the Game's Own in the Project...** and **Recolour as a Group...** for all of it, **Rename...** and **Remove from the Desk...**. An empty folder goes by itself. Several rows can be picked with Ctrl or Shift.

The newest is on top. The Desk is the folder `%LOCALAPPDATA%\EDGEfx\desk`, and lasts across restarts.

## The Project

Shows the `.effect` and `.particle` files in the open project's `source/archive`, wherever they came from, and leaves out everything else.

| On a file | What it does |
|---|---|
| A click | Opens an effect's page. A particle system opens in REDcode |
| **Refresh from Library** | Shows when the Library has a newer version than the one the project took. Takes it, after asking |
| **Add to Library** | Keeps the project's version in the EDGE Library. An effect that came from there takes its place again, with a higher version, after asking |
| **Reveal in File Explorer** | Shows the file in its folder |
| **Copy the Path** | Copies its path in the game's files |
| **Open in REDcode** | Opens the file in REDcode's editor |
| **Remove from Project...** | Moves it to the Recycle Bin, after asking. The Desk keeps its copy |

**Where an effect goes.** On the Desk an effect's path in the game's files is `edgefx\<name>.effect`. In a project it becomes `<mod name>\fx\<name>.effect`, and the particle systems it carries are named after it. So two mods never ship the same path, where one would replace the other in the game. An effect from the Library with any other path keeps it.

## The Library

One folder of your own that every EDGE tool shares, for work you keep: [The EDGE Library](https://edgemodders.ai/wiki/library.html) in the EDGE wiki.

**Add to Library**, on an effect on the Desk or in a project, asks where:

1. The first time any EDGE tool needs the Library, where its folder goes.
2. Which of your folders in it the effect goes in. The one used last comes first, and **New Folder...** makes one.
3. **In that folder**, or **Use the game path**, which puts it in the game's own folders under the one you picked, made if they are missing: those of the effect it was copied from, such as `base/fx/_library/fire`.

An effect already in the Library is replaced where it is, with its version raised, after asking. A project that took the older version shows **Refresh from Library** beside it.

| On an effect in the Library | What it does |
|---|---|
| A click | Opens its page |
| **Add to Project** | Copies it into the open project, and notes in the project's `source/library.json` where it came from |
| **Copy to the Desk** | Puts a copy on the Desk, in place of the Desk's earlier copy of it, after asking |
| **Reveal in File Explorer** | Shows the file in its folder |
| **Remove from Library** | Moves it to the Recycle Bin, after asking. Projects keep their copy |
