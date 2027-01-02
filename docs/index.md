---
title: Docs
---

# EDGE<span class="y">fx</span> docs

EDGEfx is an effects editor for Cyberpunk 2077 in VS Code: find one of the game's effects, make a copy of your own, change it in plain terms, and see it in the running game. 0.1.0, the first release, is out since 2026-12-20: EDGEfx is on the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=edgemodders.edgefx) and [Open VSX](https://open-vsx.org/extension/edgemodders/edgefx). It needs REDcode, which VS Code installs with it.

![An effect's page in EDGEfx: the game's medium fire, with Play Live and Stop on top, what it plays in plain words (7 emitters and 1 light), its timeline, and its emitters, each with Play This](assets/shots/effect-page.webp)

The game's effects are small timelines that play particles, lights, decals and sounds. Changing one by hand means editing raw files. EDGEfx reads all 4,382 of them (game 2.51), tells you in plain words what each one plays, and lets you change a copy with a few buttons. You see the result in the game, with no restart.

Particle effects in the world come first. Screen effects come later.

## Start here

1. **[Getting started](start.html):** install EDGEfx, find your first effect, and set up **Play Live** so it plays in the game.
2. **[Things to try](examples.html):** small examples, step by step. Each was tried by hand before the first release, most of them in the game.

A taste of what is on that page:

| Try | You use |
|---|---|
| A blue fire: clone the game's medium fire and turn it blue | **Clone to the Desk**, **Colour...**, **Save and Play** |
| Sparks three times as big, four times as many, flying out faster | **Change...** |
| Puffs of smoke among the flames | **Picture...**, a sheet of the game's |
| A burst of purple magic from your words, or green smoke rising, puff after puff | **Create** |
| Pistols' muzzle flashes in green, in your mod | **Recolour All Found as a Group...**, in place of the game's own |
| An effect whose change did not show in the game, fixed | **Check the Packed Copy**, **Fix** |

## What it can do

| | What it does | Read more |
|---|---|---|
| **Search...** and **Filter...** | The game's effects in the side bar, by kind. **Search...** takes a few loose words, such as `looping steam with sound`, and the list keeps the ones that have them all. **Filter...**, on every view, narrows what it shows to the rows with your words as typed in their name or path | [Getting started](start.html) |
| An effect's page | What it plays in plain words, its timeline, every emitter, and the picture sheets its particles are drawn from | [Getting started](start.html) |
| **Create** | A new effect: from a description, from one of four plain starts (one burst, again and again, many at once, rising), or from one of ten of the game's fires, smoke, steam, dust, sparks, electricity and an explosion | [Create a new effect](create.html) |
| **Shatter** | A 3D effect, in **Create**: a sphere, cube or plane, or a GLB of your own, breaks into pieces that each carry the game's fire or a picture of yours, and burst, fall or drift apart | [Shatter a shape](shatter.html) |
| **Parts** | On a copy's page: **Add Part...** (plain, from one of the game's effects, or drawn from your words), **Add Light...**, **Starts at** for when each part starts, and **Remove** | [Parts of an effect](parts.html) |
| **Clone to the Desk** | A copy of any of the game's effects, under a name of your own. The game's file is not touched | [The Desk, the Project and the Library](desk-library.html) |
| **Change...** | Bigger or smaller, more or fewer, living longer or shorter, faster or slower, on every emitter or one | [Change an effect](change.html) |
| **Colour...** | A colour wheel. The effect's light takes the colour too. Fire, sparks and lightning take their colour from heat, so their hue turns | [Change an effect](change.html) |
| **Recolour as a Group...** | One colour for many effects at once, into a folder on the Desk or into your project | [Change an effect](change.html#recolour-as-a-group) |
| **Replace the Game's Own in the Project...** | Puts your copy at the path of the game's effect, so the game plays yours everywhere it played that one | [The Desk, the Project and the Library](desk-library.html#replace-the-games-own) |
| **Picture...** | Another picture sheet for an emitter: one of the game's, an image of your own, or **From Words...** | [Another picture](picture.html) |
| **Check the Packed Copy** | Whether the game plays what your editor shows, which values differ and why. **Fix** makes the game play what the editor shows | [Check what the game plays](check.html) |
| **Play Live** | Plays an effect in the running game, in front of V or **Where V looks**, until **Stop**. **Play This** plays one emitter alone. **Install App** puts EDGEfx's small app for REDnode in the game | [Play in the game](play.html) |
| **Game Tab** | Runs the game in a tab beside the effect's page, so you never leave VS Code. Shows only when your REDcode has **Run Game in Tab** | [Play in the game](play.html#game-tab) |
| **Desk**, **Project**, **Library** | Your work in hand, in folders if you like; the effects of your REDcode project; and the EDGE Library every EDGE tool shares | [The Desk, the Project and the Library](desk-library.html) |
| Assistants | An MCP server with 14 tools, so an AI assistant such as Claude Code can find, read, check, create, shatter, change, picture, build in parts and play effects with you | [Assistants (MCP)](assistants.html) |

## A look around

The game's own pictures are left blank in these screenshots, so an emitter's picture or a gallery card may look empty. In VS Code you see them.

![EDGEfx's side bar: Create, Desk, Project, Library, and Effects with the game's 4,382 effects by kind, from Explosions 195 and Muzzle flashes 192 down](assets/shots/effects-list.webp)

*The side bar. Create on top, then your Desk, Project and Library, then the game's effects by kind.*

![The Create view with "green smoke rising from a vent" described: Start from has turned to Rising, again and again, and Colour to Green, by themselves. Below them the Generate and Create buttons](assets/shots/create-filled.webp)

*Create. As you type, your words pick how it plays and its colour. Lower in the view, **Generate** draws its picture from your words, and **Create** makes it at once, for free.*

![The colour wheel on the page of a copy, My Blue Fire: the wheel, Brightness, nine swatches, which parts it is for, and Save and Play](assets/shots/colour-wheel.webp)

*Colour... on a copy of the game's medium fire. **Save and Play** shows it in the game at once.*

![Picture... for one emitter of My Blue Fire: the sheet it has, fx_smoke_puff_8x8, Columns, Rows, Plays, Use an Image of Your Own..., From Words..., and the game's sheets that fit](assets/shots/picture-page.webp)

*Picture... The sheet plays on top as the game plays it. Below, the game's sheets this emitter can use.*

![Check the Packed Copy on a copy of q113_fake_shoots: the game does not play what the editor shows for 1 of 2 emitters, life time 0.4 to 0.7 s in the editor and 0.5 to 1 s in the game, why, what to do, and Fix](assets/shots/check-differs.webp)

*Check the Packed Copy. It says what differs, why, and what to do. **Fix** sets it right.*

![The Desk, the Project view of a project with effects in place of the game's own, and the Library view with My Blue Fire version 2](assets/shots/desk-project-library.webp)

*The Desk, the Project and the Library, as in every EDGE tool.*

## What it needs

| | For |
|---|---|
| VS Code 1.90 or later | EDGEfx |
| [REDcode](https://github.com/Edgemodders/REDcode) | Reading the game's files, and your projects. VS Code installs it with EDGEfx. On its first start it offers to download REDbridge, which does the reading. Its Keys view keeps your OpenAI key, if you have one |
| Cyberpunk 2077 on PC | Its effects are read from your own install |
| [REDnode](https://edgemodders.github.io/REDnode/) 0.78.1 or later, and Codeware 1.14 or later | Only to play effects in the game. **Install App** puts EDGEfx's small app there |
| REDcode 0.10.20 or later | Only for **Game Tab** |
| An OpenAI key of your own | Only for pictures drawn from words |
| Claude Code or another MCP client, and Node 20 or later or VS Code | Only for the assistant tools |

## What costs money

Only pictures drawn from your words: **Generate** in **Create**, and **From Words...** in **Picture...**. OpenAI draws them, on your own key, for about $0.11 a sheet of 64 pictures, or about $0.05 for one picture. The button's tooltip says the price. Each picture is kept, and can be used again for free. Nothing else in EDGEfx costs money. [What a picture from words costs](create.html#what-a-picture-from-words-costs)

## Documents

| Document | What it covers |
|---|---|
| [Getting started](start.html) | Installing EDGEfx, the first effect, and setting up Play Live |
| [Things to try](examples.html) | Small examples, step by step, from the tests run in the game |
| [Create a new effect](create.html) | From a description, from a plain start, or from one of the game's |
| [Shatter a shape](shatter.html) | A 3D effect: a shape that breaks into burning pieces |
| [Parts of an effect](parts.html) | Building an effect in layers: more parts, lights, and when each starts |
| [Change an effect](change.html) | Bigger, more, longer, faster, another colour or hue, on a copy of your own, and one colour for a group |
| [Another picture](picture.html) | Another picture sheet for an emitter, from the game, an image of your own, or your words |
| [Play in the game](play.html) | Setting up EDGEfx's app for REDnode, what Play Live does, and Game Tab |
| [The Desk, the Project and the Library](desk-library.html) | Your own copies of effects: where they are kept, and how they get into a mod |
| [Check what the game plays](check.html) | Whether the game plays what your editor shows, why not, and how to fix it |
| [Assistants (MCP)](assistants.html) | EDGEfx's tools for AI assistants such as Claude Code |
| [Design](design.html) | What an effect is in the game, what EDGEfx is to do, the phases, and what was settled |
| [The packed format](packed-format.html) | How the game keeps the settings it plays particles from, worked out from its files |
| [Tests](testing.html) | Every test, with its steps and results |
| [Dev setup](dev-setup.html) | Building, packaging and releasing EDGEfx |
| [Changelog](changelog.html) | What changed in each release |

## Roadmap status

As of 2027-01-02, EDGEfx 0.1.1.

| Phase | Status |
|---|---|
| X0 Probes and skeleton | Done, 2026-12-15: effects written by EDGEfx play in the game as its own do, and a change shows without a restart. The extension's skeleton installs and opens |
| X1 Read | Done, tested in the game on 2026-12-19: the game's effects by kind, found by words, read in plain words, and played in the game |
| X2 Change | Done, tested in VS Code and in the game on 2026-12-19 and 20: the plain-terms changes, the colour wheel and the light, a group in one colour, the game's own replaced in a project, Play Live, Play This and Where V looks, the check with **Fix**, and the Desk, Project and Library views. Later: a Properties view, with each setting by hand, and changes over a particle's life |
| X3 Pictures | Done, tested in the game on 2026-12-19: another picture sheet, from the game, an image of one's own, or one drawn from words |
| X4 New | Begun. In 0.1.1: **Create** (tested in the game on 2026-12-19), **Parts** (2026-12-30) and **Shatter**, the first 3D effects (2026-12-31). Next: **Detail...**, the other textures a part's material reads; then EDGEmat materials on solid pieces |
| X5 Use | Planned: an effect handed to EDGEbuilder, EDGEdirector and EDGEhack |
| X6 Screen effects | Planned: to be designed |
| Beside these | The MCP server for assistants, 14 tools, tried with Claude Code from 2026-12-19 on; Connect an Assistant for seven assistants; an API for other extensions |

EDGEfx is not affiliated with CD PROJEKT RED. Source code and issues: [github.com/Edgemodders/EDGEfx](https://github.com/Edgemodders/EDGEfx)
