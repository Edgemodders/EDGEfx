---
title: The packed format
---

# The packed copy of an emitter

Every emitter in an effect holds its settings twice: as readable modules, and packed, in its render data. The game plays the packed copy ([tested](testing.md) with size, 2026-12-15), so a change made in the modules has to be packed too.

Worked out on 2026-12-15 from the files of game 2.51 and nothing else. The code is `src/particles/packed.ts`; this page is what it knows.

## How sure this is

`tools/probes/packed-check.mjs` packs the modules of every emitter in the game and compares the result with the copy the game ships.

| 44,804 emitters, in all 4,382 `.effect` files and all 5,629 `.particle` files | |
|---|---|
| Every byte the same | 28,309 |
| The same but for the last bits of some numbers | 15,846 |
| Different | 625 |
| Refused: a module EDGEfx does not pack yet | 24 |

That is 98.6% right, and 99.6% for versions 10, 11 and 12 of the format, which hold 94% of the emitters. The check proves the bytes, not the look: **only a change of size has been played in the game.**

The check ran over all the files on 2026-12-17. On 2026-12-15 it had missed 629 `.particle` files, since REDbridge's search gives 5,000 at most; the share that comes out right is the same.

What the different ones are, counted once each where emitters repeat, as looked into on 2026-12-15 without those 629 files:

| Versions | Different | Why |
|---|---|---|
| 10 to 12 | 82 | 30 have other values and 47 another set of modules than their own readable side, so the game's files do not agree with themselves. 5 have another length, not looked into |
| 1, 2, 3 and 5 | 252 | Most have another length: those versions lay out something differently. Not worked out |
| 7 | 3 | Another set of modules |

**So EDGEfx does not repack an emitter whose shipped copy it cannot first reproduce.** Packing the untouched modules and comparing tells it, for any emitter, before it changes anything.

## The shape

| Part | Holds |
|---|---|
| `data` | The modules' values, one after the other, with nothing between them: first the modules that start a particle (initializers), then the ones that change it over its life (modificators) |
| `modifOffset` | The byte where the second group starts |
| `initializerSetMask`, `modifierSetMask` | One bit for each module in `data`. The bit says which module it is and which variant: fixed or random, flat or mesh, replacing or multiplying |

Modules are written in the order of their bits. A module that is off is left out.

A **record** is most of what `data` holds: how many samples (2 bytes), how many bytes with these four (2 bytes), then the samples as 32-bit floats.

| A value that is | Samples |
|---|---|
| Constant | 2, the same |
| Random | 2: lowest, highest |
| Start and end | 2 |
| A curve | Its own number, most often 16, at even times from 0 to 1 |

- **Free axes:** with one, x goes in for y and z. With two, y goes in for z.
- **Colours** are red, green and blue, each divided by 255. A colour curve is kept between 0 and 1.
- **Flat or mesh:** particles drawn as meshes (drawer type 7) have a size in three numbers and turns in 3D. All others have a size in two numbers and one turn. The modules of the other kind are left out.

## Curves

- The game adds its time step up, sample by sample, and the rounding adds up with it.
- Between two knots, the place is linear in time, for Bezier curves too.
- Cubic Bezier and Hermite curves keep two elements between their knots, quadratic ones keep one. For Hermite curves, the two are the tangents.
- Linear and quadratic curves come out exact. Cubic and Hermite curves can differ in the last bit of a number.
- A curve that the file leaves out is the game's default: 0 up to 1 at 0.33, flat to 0.66, down to 0 at 1. For a colour, white.

## The modules

Where two bits are given, the second is for a random value, or for a module that multiplies.

| Initializer | Bits | Written |
|---|---|---|
| Alpha | 0, 1 | Record of 1 |
| Color | 2, 3 | Record of 3 |
| LifeTime | 4, 5 | Record of 1 |
| Position | 6, 7 | Record of 3, offset |
| Rotation | 8, 9 | Record of 1 |
| Rotation3D | 10, 11 | Record of 3 |
| RotationRate | 12, 13 | Record of 1 |
| RotationRate3D | 14, 15 | Record of 3 |
| Size | 16, 17; mesh 18, 19 | Record of 2 (mesh 3), times the scale. A random one has a byte after it: 1 for one free axis, then 2, 4, 8 and 16 for the locks on x, y, z and w |
| SpawnBox | 20 | Extents, world space, surface only |
| SpawnCircle | 21 | Outer radius, inner radius, surface only, three zeros, world space. Every circle in the game is unturned, so the zeros are taken for its turn (not known); EDGEfx refuses a turned one |
| SpawnSphere | 22 | Six bytes (+x, -x, +y, -y, +z, -z), world space, outer radius, inner radius, force, surface only, velocity |
| Velocity | 23, 24 | Record of 3 times the scale, world space |
| VelocityInherit | 25, 26 | Record of 1 |
| VelocitySpread | 27 | Record of 1, conserve momentum |

Bits 28 and 29 stand for the texture animation's first frame and bit 30 for collision. Their values are not in `data`.

| Modificator | Bits | Written |
|---|---|---|
| VelocityOverLife | 0, 1 | Record of 3, times the scale |
| Acceleration | 2, 3 (3 for world space) | Direction, then the scale as a record of its own |
| AlphaOverLife | 4, 5 | Record of 1 |
| ColorOverLife | 6, 7 | Record of 3 |
| RotationOverLife | 8, 9 | Record of 1 |
| RotationRateOverLife | 10, 11 | Record of 1 |
| SizeOverLife | 12, 13; mesh 18, 19 | Record of 2 (mesh 3), times the scale |
| Rotation3DOverLife | 14, 15 | Record of 3 |
| RotationRate3DOverLife | 16 | Record of 3 |
| TextureAnimation | 20 by speed, 21 over life | Record of 1, a zero byte |
| Target | 22 | Position, force, kill radius, highest force |
| VelocityTurbulize | 24 | Time limit, scale, world space |
| AlphaOverEffect | 25 | Nothing |
| Collision | 26 | Nothing |
| AlphaByDistance | 27 | Near x and y, far x and y |
| Noise | 28 | Amplitude, offset, frequency, change rate, world space offset, apply to position |
| Force | 30 | Pivot, the radius squared, scale, damp |
| Orbit | 31 | Offset halved, frequency and phase in turns of 2 pi, z the other way round, phase a quarter turn on for x and z. Each as the lowest value and the distance to the highest. Then override position |
| Drag | 32 | The scale, then the drag as a record of 1 |
| SizeByDistance | 33, mesh 34 | Six records of 1: near start, end and size, then far |

## Beside `data`

The render data keeps more settings under names of their own. EDGEfx writes the ones below (`src/particles/renderData.ts`). The right-hand column is how many of the 44,804 emitters say the same on both sides.

| Setting | Written as | The same |
|---|---|---|
| The most particles at once | A copy | 44,792 |
| Each level of detail: bursts, delay, duration, switch distance, sorting | Copies | 44,727, with the birth rate |
| Birth rate | Sampled like any value; none is an empty list | |
| Loops, particles at the start, wind, sub-frame emission, the four masks, priority, kill on collision | Copies | All |
| Simulated in its own space | A copy | 44,791 |
| First frame of a texture animation | Sampled like any value | All |
| Turbulence: noise interval, duration | Copies; 0 without the module | 44,712 and 44,691 |
| Wrap and back lighting | Copies | 43,133 and 43,296: all of those in version 6 and later |

**How many** changes three of them together, since any one can be the limit: the bursts, the birth rate and the most at once.

**Writing a change:** EDGEfx changes the readable side, then writes only what that changes in the render data. Where the two sides did not agree before the change, it refuses and says so. Disagreements elsewhere are left as they are.

## Not worked out

- DepthCollision and VectorFieldAttractor (refused).
- What versions 1, 2, 3 and 5 lay out differently.
- Where the game reads a collision's friction, bounce and radius from: the render data has a place for each, and it is empty in every emitter.
- Adding and removing modules: the number of each group and their seeds are kept beside `data` too.
