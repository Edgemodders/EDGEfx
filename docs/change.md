---
title: Change an effect
---

# Change an effect

**Change...** changes a copy of your own in plain terms: one on the Desk, in a project or in the Library. The game's own effects are not changed: **Clone to the Desk** first.

| Change | What it changes | Asks |
|---|---|---|
| **Bigger or smaller** | The size particles start at | How many times as big: 2 is twice, 0.5 half |
| **More or fewer** | The birth rate, the bursts and the most at once, together, since any one of them can be what limits it | How many times as many |
| **Live longer or shorter** | How long each particle lives | How many times as long |
| **Faster or slower** | The speed particles start with | How many times as fast |
| **Colour**, also **Colour...** on the page | The colour of a material that has one of its own (`Color`, `Tint`, `EmissiveColor`). Fire, smoke, sparks and lightning take their colour from heat, so theirs is turned as near to the one you pick as it goes (`HueShift`), and cannot be made white or grey. A colour the emitter takes from its material is found there and changed for this emitter. Where a material has two colours, both turn together. With every part, the effect's light takes the colour too | A colour on a wheel, by name, or as `#3080ff`, and which emitters. **Save and Play** tries it in the game at once |

It asks which emitters: every one, or one of them. Then it saves the file in place, raises a Desk or Library item's version, and opens the page again. **Play in the Game** on the page then tries it in the game.

## Another picture

**Picture...** on each emitter gives it another picture sheet, from the game or an image of your own: [Another picture](picture.html).

## One colour for a group

In the Effects view, find some effects and press the palette icon on top, **Recolour All Found as a Group...**; or pick several with Ctrl and right-click, **Recolour as a Group...**. Each search adds to the page that is open. Choose a colour and press **Recolour**. It asks where the new ones go: **on the Desk, in a folder**, to look at and change one by one first; or in the open project, in place of the game's own. Your own effects, on the Desk or in a project, are changed where they are.

Each is made from the game's own file, so another colour later starts clean. One with no colour to change is not written, and its row says so.

## Both copies of each setting

Each emitter keeps its settings twice, and the game plays the packed copy ([Check the packed copy](check.html)). A change goes into both. An emitter whose packed copy EDGEfx cannot first write as the game does is left as it is, and the message says why.

Over copies of every ninth effect of game 2.51 (487 effects, 2,541 emitters), on 2026-12-18, with all six changes at once: 2,497 changed, and every one still agreed with its packed copy after it was saved and read back. 44 were left as they were: 37 whose packed copy EDGEfx cannot write the game's way, 5 whose own file disagreed with itself, 4 with a birth rate shared between parts of the file, 2 with a module EDGEfx cannot pack yet. `tools/probes/change-check.mjs` runs it again.

Size, how many, life and hue were played in the game on 2026-12-19 and show. Speed, a colour of a material's own and the colour wheel are not tried there yet.

## Not in it yet

- Changes to a particle's colour over its life, or its size over its life: they still multiply what it starts with.
- A Properties view, where each setting can be changed by hand.
