---
title: Another picture
---

# Another picture

Most particles are drawn from a **picture sheet**: one texture with many pictures in rows, played one after another. A fire's flames, a puff of smoke and a spark are each a sheet like that. **Picture...** gives one emitter of your effect another sheet:

- **a sheet of the game's**, from a gallery that plays them,
- **an image of your own**, one picture or a sheet of them,
- or **a sheet drawn from your words**, by OpenAI, with a key of your own.

**Picture...** is on each emitter that draws a picture, in an effect of your own: a copy on the Desk, a new effect from **Create**, or one in your project or the Library. The game's own effects have none. Clone one to the Desk first ([The Desk, Project and Library](desk-library.html)).

![The Picture page for fire_3 of My Blue Fire, beside the effect's page: the preview on top, Columns, Rows, Plays and Pictures a second beside it, the buttons Save and Play, Save, Use an Image of Your Own... and From Words..., the line "Saved: picture fx_smoke_puff_8x8.xbm, 8 by 8, 70 a second.", the note that this material takes its colour from heat, and the gallery of the game's sheets that fit, fx_smoke_puff_8x8 picked. The game's pictures are left out of this screenshot, so the preview and the cards are empty](assets/shots/picture-page.webp)

*The game's own pictures are blanked in these screenshots on purpose. In your editor the preview plays and each card shows its sheet.*

## The Picture page

Press **Picture...** on an emitter. A page opens beside the effect's page, named after that emitter.

| Part | What it does |
|---|---|
| **The box on top** | Plays the sheet picked as the game plays it: from the top left, along each row, one picture at a time. For **over its life**, its particle lives 2 seconds here |
| **Columns** and **Rows** | The sheet's grid, from 1 to 64 each. A game sheet or a grid in a file's name fills these in |
| **Plays** | How the pictures play: **over its life**, **so many a second**, or **one picture, at random**. See [How a sheet plays](#how-a-sheet-plays) |
| **Save and Play** | Saves it, then plays the effect in the running game ([Play it live](play.html)) |
| **Save** | Saves it. Nothing in the effect changes before you save |
| **Use an Image of Your Own...** | Picks a picture file from your PC |
| **From Words...** | Opens a box to describe a picture, and **Generate** has it drawn |
| **Made from your words** | Every picture you had drawn before, for any effect. Shown once there is one |
| **Sheets of the game that fit** | The game's sheets this emitter's material can read, the most used first |

After a save, the page says what it did, such as "Saved: picture fx_smoke_puff_8x8.xbm, 8 by 8, 70 a second." The effect's page shows the new sheet. The sheet is kept in the emitter's material. How it plays is also written into the packed copy the game plays ([Check the Packed Copy](check.html) says more about that copy).

## A sheet of the game's

The gallery under **Sheets of the game that fit** has every sheet the game's effects use that this emitter's material reads the same way, the most used first. Each card names the sheet, its grid (such as "8 by 8") and how many of the game's emitters use it. The cards fill in as you scroll.

- **Find** leaves the cards that have every word you type: a name, a grid or a kind, such as `smoke`, `sparks` or `8x8`.
- **A click** takes a sheet. Its grid comes with it, and the box on top plays it.
- Then **Save and Play**, or **Save**.

## An image of your own

**Use an Image of Your Own...** takes a PNG, JPG, TGA, BMP, TIFF or DDS file.

- **One picture**, or **a sheet of them in rows**.
- **A grid in the file's name** is taken, such as `smoke_8x8.png` or `smoke_4x4.png`. Otherwise it is taken as one picture: set **Columns** and **Rows** yourself.
- It shows in the box on top. Nothing changes in the effect until you save.

### Where your image goes

It becomes a texture beside the effect, named after it: `my_blue_fire_picture.xbm`, then `my_blue_fire_picture2.xbm` for another emitter's. Its sides are made the nearest size the game uses: a power of two, from 32 to 4096.

The texture goes along with the effect when it is renamed, duplicated, added to a project or to the Library, or played in the game. In a project it sits beside the effect: `my_blue_fire.effect` and `my_blue_fire_picture.xbm`.

## From Words

**From Words...** opens a box under the buttons.

![The Picture page of a small fire's emitter with From Words... open: "a licking flame" typed in Describe the picture, Make set to a sheet of 64 pictures, one motion, the Generate button, and two sheets under Made from your words. The white disc and dots are a stand-in picture from EDGEfx's own test, not one drawn by OpenAI](assets/shots/from-words.webp)

*The pictures in this screenshot come from a stand-in for OpenAI that EDGEfx's test uses, so nothing was paid for. A real one is drawn from your words.*

1. Type what the picture shows in **Describe the picture**, such as `a licking flame`.
2. Pick what to **Make**: **a sheet of 64 pictures, one motion**, or **one picture**. An emitter that plays no pictures one after another can only take one picture.
3. Press **Generate**. Its tooltip says the price.
4. A notification shows while it is drawn: about a minute for a sheet, about 10 seconds for one picture.
5. The picture plays in the box on top and is added under **Made from your words**. **Save and Play**, or **Save**, to put it on the emitter.

| | Price, on your own OpenAI key |
|---|---|
| A sheet of 64 pictures | about $0.11 |
| One picture | about $0.05 |

**Each press of Generate costs money.** The prices are worked out from what EDGEfx's own trial used on 2026-12-19, so they are near, not exact. Your OpenAI account has the real figure. While one is being drawn, another press draws nothing: EDGEfx says a picture is being made already. Only your description goes to OpenAI, with your key to pay for it. Nothing else in EDGEfx costs money.

**The key.** EDGEfx keeps no key of its own. REDcode keeps it, in its **Keys** view, and asks you the first time whether EDGEfx may use it: **Allow**. When a key cannot be used, the box says so, with a button in place of **Generate**:

| The box says | The button | What it does |
|---|---|---|
| Pictures from words are drawn by OpenAI, a paid service. You need a key of your own, from platform.openai.com | **Add Key...** | REDcode asks you for the key |
| You told REDcode that EDGEfx may not use your OpenAI key | **Show Keys** | Opens REDcode's Keys view, where you can change that |
| Pictures from words need a newer REDcode | **Show REDcode** | Opens REDcode in the Extensions view, to update it |

**What is drawn.** For a sheet, EDGEfx asks OpenAI for 64 frames of one motion in an 8 by 8 grid, starting small, growing and fading out. It asks for white and grey on black, whatever colours you name, so the colour is the emitter's. You can change the colour later with **Colour...** and keep the picture ([Change an effect](change.html)). EDGEfx makes the black clear and fades each frame out towards the edge of its cell, so nothing is cut off there.

### Made from your words

Every picture drawn is kept, since it was paid for: in `%LOCALAPPDATA%\EDGEfx\made`, as it came and made ready, with the words it was drawn from. **Made from your words** shows them all, the newest first, on the Picture page of any effect. A click takes one again, for free.

**Generate** in **Create** draws a sheet the same way for a new effect, and it is kept here too ([Create a new effect](create.html#where-pictures-are-kept) lists the files).

## How a sheet plays

What the game does with a sheet was seen in the game on 2026-12-19, with a sheet of 64 numbered pictures ([the test](testing.html#picture-sheets-in-the-game)):

- **The pictures run from the top left, along each row, then down.** The first is picture 0.
- **One picture at a time.** No blend from one to the next was seen.

**Plays** sets how:

| Plays | The number beside it | What the game does |
|---|---|---|
| **over its life** | **Pictures, of its 64** (or however many the sheet has) | Goes through that many pictures from the first, however long the particle lives. 64 plays an 8 by 8 sheet once. 11 plays only its first eleven |
| **so many a second** | **Pictures a second** | That many pictures each second, from the first. A particle that lives longer sees more of them |
| **one picture, at random** | none | Each particle shows one picture of the sheet, picked at random, and keeps it |

If **over its life** played the whole sheet, picking another sheet keeps it playing the whole new one. Turning **Plays** to **over its life** sets the whole sheet; turning it to **so many a second** starts at 12 a second.

Not tried in the game: what a particle shows once it has gone past the last picture. The box on top starts the sheet again.

## Fire, smoke and sparks read brightness

Of the game's emitters that draw from a sheet of more than one picture, nine in ten have a fire, smoke or spark material. These take their colour from heat, not from the sheet. They read a sheet's brightness and shape:

| In the sheet | What the material makes of it |
|---|---|
| Red | Where the fire is |
| Green | What light catches |
| Alpha (how clear it is) | The shape |

So the game's fire sheets look odd in the gallery: they are data, not colours. The Picture page says so for such an emitter.

**An image of your own is turned into that:** its bright parts burn, its clear parts are clear. If nothing in it is clear, its dark parts are. A picture with a clear shape on black or on nothing works best. A picture from words is made this way already.

**The colour** of such an effect is changed with **Colour...** on its page, which turns the hue of the fire ([Change an effect](change.html)).

## Try it

These are the steps the owner ran in the game, with what was seen. Each passed: [Another picture](testing.html#another-picture) and [Create, and From Words](testing.html#create-and-from-words) in the tests. [Things to try](examples.html) has more. You need the game running with REDnode and EDGEfx's app for **Save and Play** ([Play it live](play.html)).

### Puffs in a fire

1. In **Effects**, find `lib fire medium`. Right-click `lib_fire_medium`, **Clone to the Desk...**, and call it `Picture Fire`.
2. On its page, on the fourth emitter, **fire_main**, press **Picture...**. The gallery opens beside the page, with the sheet it has now playing on top.
3. Click `fx_smoke_puff_8x8`, then **Save and Play**. Among the flames are puffs that were not there before, in the fire's amber: a fire's material colours whatever it draws by its heat, so the puffs are never grey.
4. Press **Play This** on that emitter. It is the puffs alone.

Use **fire_main**, not the third emitter, **fire_area_sucked**: that one draws its picture as streaks along their path, so its puffs are only a faint haze (seen in the game by EDGEweb, 2026-12-29).

### Your own picture in the flames

1. On the sixth emitter of `Picture Fire`, **fire_lick**, press **Picture...**, then **Use an Image of Your Own...**. Pick a bold, filled shape on black or on nothing, such as a heart: a lick is only 25 to 50 cm across, so thin lines get lost (a filled heart showed at once from 2 m; a thin lightning bolt could not be made out).
2. Set **Plays** to **one picture, at random**, and press **Save**.
3. Press **Play This** on **fire_lick**, stand about 2 m away, and wait a few seconds: a lick starts 2 to 5 s in. You can make out your picture, in the fire's colours.
4. **Add to Project**, then open the mod's `fx` folder: `picture_fire.effect` and `picture_fire_picture.xbm` are there.

Use **fire_lick**, not **fire_area_sucked**: that one draws its picture as streaks, at 5% strength, so a picture of your own is hard to see on it.

### Flames from your words

This costs about $0.11 at OpenAI.

1. In **Create**, leave the description empty, pick **Fire, small** under **Start from**, and press **Create**.
2. On its first emitter press **Picture...**, then **From Words...**. Describe a flame, and press **Generate**.
3. After about a minute your picture plays on top, and is under **Made from your words**.
4. **Save and Play**. The fire still looks like a fire, with your flames in it.

### With an assistant

An AI assistant can do the same through EDGEfx's MCP server, with the tool `fx_picture`: a game sheet, an image, or a picture from words ([Assistants](assistants.html)). A picture from words costs the same as above, and the tool tells the assistant to say so and get your yes first.

In the owner's run, `Fast Sparks` was a copy of `lib_sparks_impact_small_02` on the Desk, and a flame had been drawn before. Asked "Give Fast Sparks' first emitter the flame picture I made before, and play it", Claude Code found the picture, asked first, drew no new one, and the effect changed in the game ([the test](testing.html#before-the-first-release-three-small-ones), step 3).

## Not in it yet

- **An animation for an emitter that plays none.** Such an emitter shows the first picture of a sheet, and **Plays** is not offered. It can take one picture from words, not a sheet.
