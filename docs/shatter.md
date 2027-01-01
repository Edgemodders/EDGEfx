---
title: Shatter a shape
---

# Shatter a shape

**Shatter** makes a 3D effect: a shape breaks into pieces, and each piece carries a picture, the game's fire unless you give it another. A sphere of fire bursts into burning triangles that fly out, turn and burn away. A cube drops in burning pieces. A shape of your own, from a GLB file, does the same.

It is in **Create**, at the top of EDGEfx's side bar, as the **Shatter** group of **Start from**. The new effect goes on your **Desk** and its page opens, as any new effect does.

## The form

Pick one of Shatter's starts in **Start from**, and these show in place of **Metres across** and **Seconds**:

| | |
|---|---|
| **Start from** | **Sphere, 20 pieces**, **Sphere, 80 pieces**, **Cube, 12 pieces**, **Plane, 32 pieces**, or **A 3D file (GLB)...**: a window asks for the file when you press **Create** or **Generate** |
| **Motion** | **Burst**: pushed out from a point a little below the middle, the pieces nearer it faster, each spinning. **Fall**: the pieces drop, and land on what is below them. **Drift**: they spin off slowly, as in space |
| **Strength** | How fast a burst pushes the pieces out: 0.1 to 50 metres a second, 3 at first. A fall takes a fifth of it, a drift two fifths |
| **Metres across** | How wide the shape is before it breaks: 0.05 to 20 m, 1 at first |
| **Seconds** | How long each piece lives, burning, before it is gone: 0.5 to 30 s, 4 at first. Each piece shrinks away over the last part of it |
| **Colour** | **As it is** keeps the fire's own colour. Another colour turns the fire, as **Colour...** does on any fire |
| **Generate** | Draws a picture sheet from your words for the pieces, in place of the fire. **It costs money**: the tooltip says about how much |
| **Create** | Makes it at once, for free, with the game's fire on each piece |

Making the pieces takes about half a second each: a note in the corner counts them. A sphere of 20 is ready in about ten seconds.

## A shape of your own

Any GLB file (binary glTF) works, such as a simple prop from EDGEfab. Each of its triangles becomes a piece, so it may have **at most 90 triangles**. A model with more is refused in words: make it simpler first, for example with Blender's **Decimate**. The shape is centred and made as wide as **Metres across**, whatever its own size.

The window opens in EDGEfab's folder when EDGEfab is installed.

## What it makes

Each piece is a part of its own, with one particle drawn as a small mesh: the piece's triangle, both sides. The meshes are files beside the effect, named after it (`<effect>_piece01.mesh` and on), as a picture of your own is. They go along wherever the effect goes:

- **Try in Game** and **Play Live** play the pieces with it.
- **Add to Project** and **Add to Library** copy them, and rename them for the effect's new path.
- **Remove** in a project takes them away with the effect.

On the effect's page it reads as a burst of many parts, one for each piece (`piece_01` and on). Change it as any effect of your own: **Change...** makes its pieces bigger or live longer, **Colour...** turns the fire, **Picture...** gives a piece another picture.

## Limits

| | |
|---|---|
| Pieces | Up to 90. EDGEfx puts at most 15 in each of the effect's particle systems: the game's own effects never have more, and 20 in one crashed the game when it was tried |
| Pieces hitting each other | They do not: the game has no physics between particles. Each piece flies from its own start, slowed by drag, or pulled down by gravity in a fall |
| The picture | Each piece carries the whole picture. One picture across the whole shape, which breaks with it, is for later |
| A piece in flight | With the fire, a piece reads as a tongue of flame, not as a triangle with straight edges. In the whole sphere, before it breaks, the triangles' seams show |
| Facing | A played effect keeps its direction in the world, whichever way V faces. A round shape looks the same from every side, but the plane faces along the world's north and south: from the east or west it is a thin line. Turning an effect to face V is for later |

How it was worked out, in the game: [3D effects in the design](design.html#3d-effects-pieces-that-carry-a-picture-draft-2026-12-29).

## For assistants

`fx_shatter` does the same for an assistant, and asks you first. See [Assistants](assistants.html).
