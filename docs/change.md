---
title: Change an effect
---

# Change an effect

EDGEfx changes a copy of your own in plain terms: bigger, more, longer, faster, or another colour. The game's own effects are never changed. **Clone to the Desk** first, then change the copy ([The Desk, the Project and the Library](desk-library.html)).

| To do this | Use | Where |
|---|---|---|
| Make it bigger, more, longer or faster | **Change...** | On the copy's page, or right-click it on the Desk, in the Project or in the Library |
| Give it another colour | **Colour...** | On the copy's page, or **Change...**, **Colour, on a wheel** |
| Give many effects one colour | **Recolour as a Group...** | Right-click effects in the Effects view, on the Desk or in the Project; or the palette on top of the Effects view after a search |
| Put your copy where the game's effect is | **Replace the Game's Own in the Project...** | Right-click it on the Desk or in the Library, or a folder on the Desk |
| Give a copy another name | **Rename...** (F2) | Right-click it on the Desk |
| Make a second copy to try something else | **Duplicate...** | Right-click it on the Desk |
| Give an emitter another picture sheet | **Picture...** | On each emitter of the copy's page that has a picture: [Another picture](picture.html) |

To see a change, press **Play Live** on the page. It plays the copy in the running game, with no restart ([Play in the game](play.html)).

## Change...

![The Change... list: Bigger or smaller, More or fewer, Live longer or shorter, Faster or slower, and Colour, on a wheel](assets/shots/change-menu.webp)

**Change...** asks what should change, then how many times, then which emitters.

| In the list | What it changes | What to type |
|---|---|---|
| **Bigger or smaller** | The size particles start at | How many times as big: `2` is twice the size, `0.5` half |
| **More or fewer** | How many particles: the birth rate, the bursts and the most at once, together, since any one of them can be what holds it back | How many times as many |
| **Live longer or shorter** | How long each particle lives | How many times as long |
| **Faster or slower** | The speed particles start with | How many times as fast |
| **Colour, on a wheel** | Opens the colour wheel on the page: [below](#colour) | Nothing |

The number must be above 0. An effect with more than one emitter then asks **Every emitter**, or one of them by name.

EDGEfx saves the file in place and opens the page again. A message says on how many emitters it changed what, such as "size times 3", and why any were left as they were. A copy on the Desk or in the Library gets a higher version. A project that took an older version from the Library shows **Refresh from Library**.

Each change multiplies what the copy has now. **Bigger or smaller** with `2`, done twice, makes it four times as big.

## Colour

![The colour wheel on My Blue Fire's page: the wheel, Brightness, the number, nine colours by name, which parts it is for, and Save and Play, Save, Cancel](assets/shots/colour-wheel.webp)

**Colour...** on a copy's page opens a colour wheel. It shows only when the copy has a part whose colour EDGEfx can change, or a light.

| On the wheel | What it does |
|---|---|
| The wheel | Round the wheel is the colour; from the middle out, how strong. Drag on it, or use the arrow keys: left and right turn it, up and down go in and out |
| The two colours at the top | The colour it has now, and the new one |
| **Brightness** | How bright the colour is |
| **As a number** | The colour as a number, such as `#3080ff`. Type one to use it |
| Nine squares | Red, orange, yellow, green, cyan, blue, purple, pink and white. A click takes one |
| **For** | **Every part that has a colour, and the light**; **Only the light**; or one emitter whose colour can change. Shows when the effect has more than one emitter, or a light |
| **Save and Play** | Saves the colour and plays the copy in the game at once |
| **Save** | Saves the colour |
| **Cancel** | Closes the wheel, with nothing changed |

What a colour changes depends on the part's material.

| The part | What happens |
|---|---|
| Fire, smoke, sparks and lightning | Their colour comes from heat. There is no colour to set, only a hue to turn. EDGEfx turns it as near to your colour as it goes. Brightness and paleness stay their own. They can take another colour, but not white or grey. The emitter's name in **For** says "(from heat)" |
| A material with a colour of its own, such as the Blackwall's | That colour becomes yours. A colour the emitter takes from its material is found there and set on the emitter itself, so the material is not changed |
| A material with two colours | Both turn together, so they stay as far apart as they were |
| A white part whose colour is only in its material | Left as it is when every part is picked, since its picture gives it its colour. Pick that emitter alone in **For** to change it |
| The effect's light | Takes your colour, as bright as it was, when you pick every part or **Only the light**. A colour for one emitter leaves the light as it is |

## Recolour as a Group

![The Recolour a group page after Recolour: the colour wheel in green, and four fire effects ticked, three saying "6 of 7 emitters and its light" and one "4 of 5 emitters and its light"](assets/shots/recolour-group.webp)

One colour for many effects at once, such as every flash of a pistol.

1. Pick the effects. In the Effects view, find some, then press the palette on top of the view, **Recolour All Found as a Group...**. Or select several with Ctrl or Shift, right-click, **Recolour as a Group...**. On the Desk, right-click a folder to take all of it.
2. The **Recolour a group** page opens, with every effect ticked. Effects you pick while it is open join it, so a group can come from more than one search. The game's effects and your own do not mix: picking the other sort starts the list again. **All** and **None** tick or clear them all.
3. Choose a colour on the wheel and press **Recolour**.

For the game's effects, it then asks where the new ones go. The game's own files are never changed.

| Choice | What it does |
|---|---|
| **On the Desk, in a folder** | Asks for a folder name, such as "Recoloured green". To look at, play and change one by one first. From there the whole folder can go into a project |
| **In** *your project*, **in place of the game's own** | Puts them in the project open in REDcode, at the game's own paths. With the mod installed, the game plays yours everywhere it played its own |

If the folder or the project already has some of them, it asks before it replaces them. Your own effects, on the Desk or in a project, are changed where they are, with no question.

Each row then says what became of it, such as "6 of 7 emitters and its light". One with no colour to change is not written, and its row says so. A message says how many were recoloured and where they are.

Each is made from the game's own file, so another colour later starts clean.

![The Desk with the folder "Recoloured green" and the four effects the group made in it](assets/shots/desk-folder.webp)

## Replace the Game's Own in the Project

A copy on the Desk plays only where you ask it to. For the game to play your version in its own places, the changed file has to sit at the game's own path, in a mod. **Replace the Game's Own in the Project...** does that.

Right-click a copy on the Desk or in the Library, several of them, or a folder on the Desk. It asks once for all of them, then puts each in the project open in REDcode, at the path of the game's effect it was copied from. The Project view marks each "in place of the game's own".

![The Desk, the Project view with effects "in place of the game's own" and one "newer in the Library (v2)", and the Library view](assets/shots/desk-project-library.webp)

- It needs a project open in REDcode.
- It works only for a copy of one of the game's effects. EDGEfx says so for one that did not come from the game.
- Two copies of the same game effect cannot both go in its place. Pick the one you want.
- A file already at that path in the project is written over, and the question says so first.
- The particle systems inside get names of their own, under `edgefx\own\`, since other game effects use the same ones under the old names.

Then pack and install the project with REDcode, as any other mod.

## Rename and Duplicate

| On a copy on the Desk | What it does |
|---|---|
| **Rename...**, or F2 | Gives it another name. Its file and its path in the game's files take the name too. Copies already in a project or the Library keep theirs. If its page is open, it opens again under the new name |
| **Duplicate...** | Makes another copy on the Desk, in the same folder, as "*name* copy". Change the name in the box if you like. Pictures of its own go with it |
| **Rename...** on a folder | Gives the folder another name. The effects in it keep their own |
| **Move to Folder...** | Puts it in a folder on the Desk, a new one or one that is there |

## Try it

Each of these passed in the game or in VS Code in EDGEfx's own tests ([Tests](testing.html)). For the steps in the game you need REDnode, Codeware and EDGEfx's app in the game ([Play in the game](play.html)), a save loaded, and V somewhere open. More are in [Things to try](examples.html).

**Bigger, more, longer sparks.**

1. In Effects, find `lib sparks impact small`. Clone `lib_sparks_impact_small_02` to the Desk, as **Test Sparks**. Press **Play Live**: the game's own sparks.
2. **Change...**, **Bigger or smaller**, type `3`, **Every emitter**. Press **Play Live**. The sparks are about three times as big.
3. **Change...**, **More or fewer**, `4`, **Every emitter**. Press **Play Live**: about four times as many.
4. **Change...**, **Live longer or shorter**, `3`, **Every emitter**. Press **Play Live**: they stay longer before they go.

**Faster sparks.** Clone the same sparks as **Fast Sparks**. **Change...**, **Faster or slower**, `3`, **Every emitter**, then **Play Live**. They fly out faster and further.

**A green fire, a red one, then a blue light.**

1. Clone `lib_fire_medium` to the Desk, keeping the name it offers, `lib_fire_medium copy`. Right-click the copy, **Rename...** (or F2), and type `Green Fire`.
2. On its page press **Colour...**. Press the green square, then **Save and Play**. The flames are green.
3. **Colour...** again, pick a red on the wheel, **Save and Play**. The flames are red.
4. **Colour...** again, pick a blue, **Save and Play**. The light on the ground is blue too.

**The Blackwall in blue.** Find `blackwall dynamic example ground` and press **Play Live**: it shows in red, in front of V. Clone it to the Desk, **Colour...**, a blue, **Save and Play**. It is blue where it was red.

**Green pistol flashes, in the game's own places.**

1. Open a REDcode project for a test mod.
2. In Effects, find `w pistol muzzle`, then press the palette on top of the view. A page with 52 effects.
3. Press the green square, **Recolour**, and choose **In** *your project*, **in place of the game's own**. Each row says what was changed. The Project view has 44 of them: the other 8 have no colour to change.
4. Pack and install the project with REDcode, and load a save.
5. Draw a pistol and fire it, somewhere dark if you can. The flash is green.
6. Take the mod out again when you are done.

**A group on the Desk first.** Find some effects, **Recolour All Found as a Group...**, pick a colour, **Recolour**, and choose **On the Desk, in a folder**. Open one from the folder, change it, play it. Then right-click the folder, **Replace the Game's Own in the Project...**: one question for all, then they are in the project.

## Both copies of each setting

Each emitter keeps its settings twice, and the game plays the packed copy ([Check what the game plays](check.html)). Every change goes into both. An emitter whose packed copy EDGEfx cannot first write as the game does is left as it is, and the message says why. A change that goes wrong half way puts that emitter back as it was.

Over copies of every ninth effect of game 2.51 (487 effects, 2,541 emitters), on 2026-12-18, with all six changes the check knows at once (size, how many, life, speed, colour and hue): 2,497 changed, and every one still agreed with its packed copy after it was saved and read back. 44 were left as they were, each with its reason. `tools/probes/change-check.mjs` runs it again.

## What has been seen in the game

| Change | Seen in the game |
|---|---|
| Bigger, more, longer, and sparks turned to another hue | Yes, 2026-12-19 |
| Faster | Yes, 2026-12-20 |
| The colour wheel on fire: green, then red | Yes, 2026-12-19 |
| The light taking the colour | Yes, 2026-12-19 |
| A material's own colour: the Blackwall's red made blue | Yes, 2026-12-19 |
| A group put in place of the game's own: pistol flashes | Yes, 2026-12-20 |
| The Blackwall's effects put in place of the game's own | **Not seen yet**: the test needs the Blackwall gun or a save near Songbird's attack |

Rename, Duplicate, a group into a folder on the Desk, and a folder put in place of the game's own passed in VS Code.

## For an assistant

An AI assistant can make the same changes with the tool `fx_change`, and also turn a hue by a number from 0 to 1: [Assistants (MCP)](assistants.html).

## Not in it yet

- Changes to a particle's colour or size over its life. A change multiplies what it starts with.
- A Properties view, where each setting can be changed by hand.
- Adding parts to an effect, or taking them away: a later version adds them.
