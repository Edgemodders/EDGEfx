---
title: Another picture
---

# Another picture

Most particles are drawn from a **picture sheet**: one texture with many pictures in rows, played one after another. **Picture...**, on each emitter of a copy of your own, gives it another.

| | |
|---|---|
| **From the game** | Every sheet the game's effects use that this emitter's material can read, the most used first. Find one by a word or a grid, such as `smoke` or `8x8`. A click takes it, with its grid |
| **Use an Image of Your Own...** | Any common picture file: one picture, or a sheet of them in rows. A grid in its name, such as `smoke_4x4.png`, is taken. Otherwise set the columns and rows |
| **Plays** | **Over its life**: so many pictures, however long the particle lives. **So many a second**. Or **one picture, at random** |
| **Save and Play** | Saves it and tries it in the running game |

The box on top plays the sheet as the game does: from the top left, along each row, one picture at a time.

## Fire, smoke and sparks

Their materials take the colour from heat, so a sheet gives them brightness and shape, not colours. An image of your own is turned into that: its bright parts burn, its clear parts are clear. If nothing in it is clear, its dark parts are. Change the colour with **Colour...** on the effect's page.

## Where your image goes

It becomes a texture beside the effect, named after it: `blue_fire_picture.xbm`. It goes along when the effect is renamed, duplicated, added to a project or to the Library, or tried in the game. Its sides are made the nearest size the game uses, from 32 to 4096.

## Not in it yet

- Pictures made from words. That is the next step.
- An animation for an emitter that plays none: it shows the first picture.
- The soft change from one picture to the next that some materials have.
