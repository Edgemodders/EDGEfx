---
title: Design
---

# EDGEfx: design

Draft 4, 2026-12-15. Draft 1 was written by the EDGEweb session from a talk with the owner that day; draft 2 added what EDGEfx's own session read from the game's files, and the owner's answers to the four open questions; draft 3 added the results of the probe in the game; draft 4 adds the ten effects' results. Status: **agreed with the owner on 2026-12-15:** the answers under "Settled with the owner", and the phases X0 to X6 in their order, with the packed format worked out first. X0 is built; the tool itself starts with X1.

## The owner's direction

From the owner, 2026-12-15:

- "The second tool is called EDGEfx and is specifically an effects editor."
- "REDbridge is currently adopting many features from the NCWE tool and I see that effects are part of that. So having a dedicated effects editor makes a lot of sense."
- "It would include AI integrations for prompting any effects bitmaps, sprites or other things that effects carry with them."
- Both particle effects in the world and screen effects matter. "Start with particle effects in the world."

## What an effect is in the game

Read from the game's own type descriptions and files through REDcode and REDbridge on 2026-12-15 (game 2.51).

| File | Type | Holds |
|---|---|---|
| `.effect` | `worldEffect` | A small timeline: a `length`, a root group of tracks, a list of events on them, loops, and named input parameters. One effect plays particle systems, lights, decals, sounds and more at set times |
| `.particle` | `CParticleSystem` | A list of emitters, a prewarming time, hide distances and a rendering plane (scene, background, weapon) |
| An emitter | `CParticleEmitter` | A name, a list of modules (what makes the particles appear, move, change size and colour), a material, a drawer (a billboard by default), a maximum count, loops, wind influence, masks (inside a car, inside an interior, above or under water), levels of detail |
| The picture | A material with ordinary textures (`.xbm`), most often written inside the emitter rather than in a file of its own | Often a sheet of frames: see "The picture sheet" below |

- The game keeps a shared library under `base\fx\_library\` and quest effects under `base\fx\quest\` and `ep1\fx\quest\`. A search for "explosion" alone finds 307 files.
- **Ink is not part of this.** Ink is the game's UI system; its atlases are for HUD and menu art. (The owner asked whether effects use ink maps.)
- How an effect is started: the game's scripts have an effects system that plays an effect file at a place and gives back a handle to end it, and helper calls that start an effect on an entity by name. Playing one at a place works from REDnode ([tested](testing.md)); so does stopping it, where the game's own script operation for playing effects plays it and keeps its handle. Starting one on an entity was read in the scripts, **not tried**. A world node in a sector, for an effect that is part of a place, and quest or scene events are from general modding knowledge, **not checked**.

### What a survey of the game's files showed

All 4,382 `.effect` files and 5,000 of the 5,629 `.particle` files were read on 2026-12-15 (one search gives 5,000 at most). The check of the packed copy has since read them all. The counts of emitters, modules and materials below are from the `.particle` files, with 18,829 emitters; the effects' own copies hold 23,442 more.

| Found | What it means for EDGEfx |
|---|---|
| **An effect usually carries its own copy of its particle system.** 6,175 of 6,257 particle entries in effects are embedded | A clone changes the copy inside the `.effect`. Changing only the `.particle` file may do nothing |
| **Every emitter holds its settings twice:** the readable modules, and a packed copy in its render data | **The game plays the packed copy** ([tested](testing.md) with size). EDGEfx writes both, so the modules still say what plays |
| The packed copy is the modules' values, one after the other. Packed again from the modules, 98.6% of the game's emitters come out as the game ships them ([the packed format](packed-format.md)) | EDGEfx can write it. An emitter that it cannot reproduce untouched is not repacked |
| Modules carry the game's own plain labels ("Initial size", "Life time", "Color over life") | The plain-terms view can start from them |
| There are 39 kinds of module. Size and life are on nearly every emitter; size over life, speed, frame animation and alpha over life on most | Those come first |
| About half of the emitters (9,792) use one fire-and-smoke material, whose colour comes from a temperature and a hue | **Colour is often in the material, not in the modules.** Seen on a library spark the game has in red and in blue: the start colour is the same red in both, and the material's hue differs |

### The picture sheet

- About half of the emitters (9,710) have a material that splits its picture into a grid. The commonest grids are 8 by 8 (4,406) and 2 by 2 (2,796).
- The material holds the columns and the rows. A module holds the first frame and the speed.
- Not checked: how the frames blend, and what each channel of the sheet holds.

## What EDGEfx is

A VS Code extension for making and changing effects, with the running game as its preview.

| Tool | Owns | Does not own |
|---|---|---|
| **EDGEfx** | The effect and its particle systems: the timeline, the emitters and their modules, the picture sheet's layout, trying it in the game | Materials and textures as such |
| **EDGEmat** | The emitter's material and textures, and making a texture from words or a picture | The effect |
| **EDGEwave** | A sound an effect plays | |
| **REDcode** | The project, packing, the 3D view | |
| **REDbridge** | Reading and writing `.effect` and `.particle` | |
| **REDnode** | Playing an effect in the running game and swapping a changed archive in | |
| **EDGEdirector, EDGEbuilder, EDGEhack, EDGEfab** | Users of effects: on a timeline, placed in a scene, on a quickhack, on a weapon or prop | |

## The preview is the game

Drawing particles in VS Code so that they look like the game's would mean writing the game's particle simulation and shaders again, and it would never match. So:

| Where | Shows |
|---|---|
| **The game, through REDnode** | The real effect. Try in Game plays it at a spot in front of V; change a value and it plays again. This is the preview that counts |
| **The editor** | The structure: the timeline, the emitters as rows, each module's numbers and curves, the picture sheet with its frames |
| **Later, perhaps** | A rough sketch of an emitter in REDcode's 3D view (count, direction, size over life), labelled as a sketch |

This makes two probes the first work, before any editor. EDGEfx's own session runs them (the owner, 2026-12-15); REDbridge and REDnode are asked only if something turns out to be missing:

| Probe | Question | Passes when |
|---|---|---|
| **P-F Files** | Can REDbridge read a `.effect` and a `.particle` and write them back with nothing lost, and change one value? | Ten game effects of different kinds go to JSON and back and the game plays them the same; one with a changed colour plays changed |
| **P-P Play** | Can REDnode play an effect from a mod's archive at a place, stop it, and play it again after the archive is swapped, with no restart? | A cloned game effect in a test mod plays in front of V, is changed, swapped in with `archives.reload`, and plays changed |

| Probe | So far |
|---|---|
| **P-F** | **The files half passed on 2026-12-15:** 91 of 91 library files came back with every value the same ([tests](testing.md)). **A changed effect played changed in the game the same day**, in size and in hue, for one spark. **Nine of ten effects of different kinds, written whole by EDGEfx, looked the same as the game's own;** the tenth, flies, was seen but is too small and fast to compare |
| **P-P** | **Passed on 2026-12-15:** a changed effect played after a swap of about 0.14 s, with no restart and nothing new in REDnode. Stopping an effect that loops passed the same day; ending one softly was asked for, but a difference was not seen |

P-P's answer decides the tool's feel: seconds from a change to seeing it, not a game restart each time. So the game stays the preview, and the editor sketch stays "later, perhaps".

P-F's answer adds a piece of work: **a writer for the packed copy**, which turns an emitter's modules into the form the game plays. It can be checked without the game: written from the modules of the game's own emitters, it must give the same bytes the game ships. **Written on 2026-12-15, for the modules' values:** right for 98.6% of the game's emitters ([the packed format](packed-format.md)). What the render data keeps beside them is written too, how many particles among it.

## The first slice: change a game effect

Agreed in outline with the owner (2026-12-15): start from the game's effects, in the world.

| Step | What the modder does | What EDGEfx does |
|---|---|---|
| 1 | Finds an effect by name or by words ("sparks", "smoke from a pipe") | Lists the game's effects, with what each plays |
| 2 | **Clone and Modify** | Copies the effect, with the particle systems it carries, into the project under new names, so the game's own files are not replaced |
| 3 | Changes it in plain terms: colour, size, how many, how long, how fast | Finds what holds each one, a module or the material, and changes it. A module's change goes into the packed copy too; the raw numbers stay reachable |
| 4 | Changes the picture: picks another sheet, or asks for one in words | Sends the request to EDGEmat (below); sets the sheet on the emitter's material |
| 5 | **Try in Game** | Packs, swaps the archive in, plays it in front of V |
| 6 | **Add to Project** or **Add to Library** | Writes the files into the open REDcode project; in the Library an effect is an asset item (kind `effect`, to be agreed with EDGEbuilder, which keeps the Library's rules) |

It follows the other tools' pattern (EDGEhack's Clone and Modify, EDGEfab's Desk): a Desk for work in hand, the Library for keeping, a project for a mod.

After that slice, in an order to agree: a new effect from nothing; an emitter added to an effect; putting an effect to use (handing it to EDGEbuilder to place in a scene, to EDGEdirector for a timeline, to EDGEhack for a quickhack); then screen effects.

## X1: find, read and play

Agreed with the owner on 2026-12-15, with **Play** brought forward from X2, since a name alone says little. Built the same day in EDGEfx 0.0.2; its hand test is not run.

| Part | How it works |
|---|---|
| **The list** | Every `.effect` is read once through REDcode's REDbridge (about 20 s) and the list kept until the game's archives change. A kind comes from the effect's name, then its folders, then its emitters' names: 600 of 4,382 stay "Other" |
| **Find** | Every word typed must begin one of the effect's words: its path, its kind and other words for it, where it belongs, its emitters, whether it loops, and whether it has light, sound or decals |
| **The page** | Says only what the file says. A colour that comes out of a material's temperature and hue is given as that, not as a guess at what it looks like. A force whose unit is not known has no unit |
| **Pictures** | The emitter's main texture as the game stores it, with the grid its material gives |
| **Play** | REDnode's editor channel calls EDGEfx's app in the game (`rednode/`), after the player's Allow. The app plays through the game's own script operation, so the effect can be stopped |

It reads the game's files and changes nothing.

## The views: Desk, Project, Library, Effects

Agreed with the owner on 2026-12-15, who asked that EDGEfx take the views the other EDGE tools share. Built the same day in EDGEfx 0.0.3; its hand test is not run. How they work, for modders: [The Desk, the Project and the Library](desk-library.md).

| Part | How it works |
|---|---|
| **The look** | EDGEhack's order, icons, questions and empty-view texts. The Effects view stays as X1 made it, below the three |
| **Cloning** | Brought forward from X2, or the Desk would be empty. The copy is the same effect under a new path. Every one of the game's 4,382 effects was cloned and read back with the same values ([tests](testing.md#the-desk-project-and-library-views)) |
| **Paths** | `edgefx\<name>.effect` on the Desk and in the Library, `<mod name>\fx\<name>.effect` in a project, so two mods never ship the same path |
| **The item** | The Library's shape on the Desk too: `<name>.effect.asset` with `asset.json` and `source/archive`. EDGEfx adds one field, `from`: the game effect it was copied from |
| **The Library** | `effect` is one of the kinds in the Library's [shared rules](https://edgemodders.github.io/EDGEbuilder/library.html#items) since their draft 6, 2026-12-15 ([EDGEbuilder #16](https://github.com/Edgemodders/EDGEbuilder/issues/16)), and **Add to Library** shows since EDGEfx 0.0.5 |

Not taken: a **Game Assets** view, since Effects is that for EDGEfx. A **Properties** view, with the selected emitter's colour, size, count and time, comes with X2, when there is something to edit.

## X2: changes in plain terms, a first slice (2026-12-18)

Built on 2026-12-18 in 0.0.12 while the owner was away, at their word to build on without stopping. **The owner agreed it the same day**, after it was built. [Change an effect](change.md) says what it does.

| Part | How |
|---|---|
| The changes | Bigger, more, longer, faster: a module's value or scale times a number, and "how many" (`howMany`). Colour: a material's own `Color`, `Tint` or `EmissiveColor`. Hue: `HueShift` of fire, smoke and lightning materials (about three quarters of the game's emitters use the fire-and-smoke one) |
| Both sides | Each change is made on the readable side, then `sync` writes the packed copy. An emitter it cannot reproduce first is put back and named |
| Where | **Change...** on a Desk, project or Library row and on its page; `fx_change` for assistants. Never a file in the game's folder |
| Checked | Copies of 487 effects, all six changes at once: 2,497 emitters changed, none broken, 44 left as they were. Not tried in the game |

Still to plan: a Properties view, and changes over a particle's life.

## From a modder's questions (2026-12-18)

A modder building a spell effect (Firebolt) in WolvenKit asked how the authored settings differ from what the game plays: their flash stayed bright for 118 ms in the game, against 267 ms in their own preview. Their questions point at gaps EDGEfx meets anyway. Agreed with the owner on 2026-12-18:

| Their question | What EDGEfx does | When |
|---|---|---|
| Authored settings against what the game plays | **Check an effect:** packs each emitter's modules again and says where the file disagrees with itself (`reproduces` in `src/particles/renderData.ts`, the 98.6% check). A file whose modules were changed without its packed copy plays the old values: P-P showed it with size | **Built 2026-12-18** in 0.0.9 ([Check the packed copy](check.md)), hand test not run |
| One emitter on its own | **Solo an emitter:** Play plays a copy with the other emitters making none, as the signs in the air probe does | **Built 2026-12-18** in 0.0.11, works in the game (2026-12-19). Called **Play Only This** since 0.0.14 |
| A replay at a fixed wall contact | **Play on a surface:** where V looks, at the wall or floor REDnode's `world.ray` meets, in place of a distance ahead | **Built 2026-12-18** in 0.0.11 as **Where V looks**. Works in the game since 0.0.15 (2026-12-19). **Try in Game** beside it: works in the game since 0.0.14 (2026-12-19) |
| A `.particle` or `.xbm` swapped without a restart | **A test in the game:** only the `.effect` is proven to swap (P-P) | **Both do** (2026-12-19, [testing](testing.html)) |
| Which tile TAM_LifeTime shows | **A test in the game:** a sheet with a number on each tile, played in each animation mode. A made sheet has to play in its order | **Known** (2026-12-19): along each row, from the top left; its speed is how many pictures it goes through over the life |
| Brightness over time | One graph of what the alpha comes from: the cooked curve, the effect's alpha, the fade by distance. Measuring it against frames of the game is a larger tool | After X2 |
| An agent inspecting it | Check, Solo and Play on a surface as tools of the MCP server | With the MCP server |

## AI in EDGEfx

| Use | How | Cost |
|---|---|---|
| **A picture sheet from words** ("a puff of grey smoke, 8 frames") | Through EDGEmat's texture making, with a new output shape: frames in a grid, transparent background, the same puff changing from frame to frame. EDGEfx gives the grid; EDGEmat makes and imports the texture | The image service's price per picture; the modder's own key, asked before each spend, as in EDGEmat |
| **An effect from words** ("make these sparks blue and twice as wide") | An assistant with EDGEfx's MCP tools: find, describe, clone, change a value, try in game | The assistant's own |
| **Describe an effect** | EDGEfx reads the file and says in plain words what it plays and when | None |

Frames that read as one motion are the hard part of a sheet from words. A trial on 2026-12-19 made sheets of 64 frames as one picture of a grid, and by measure they are as steady as the game's own smoke ([testing.md](testing.md#a-sheet-from-words-the-trial)). They passed in the game the same day.

**Built on 2026-12-19, in 0.0.26, and passed in the game the same day:** **From Words...** on the Picture page, and the **Create** view ([Create a new effect](create.md)), at the owner's word: a description, or a template to start from, then the effect's own page. EDGEmat's core is on npm with the picture making in it (`generateImage`), so EDGEfx calls that, and nothing was needed of EDGEmat.

## After the first release: parts, detail, materials

Agreed with the owner on 2026-12-20, in this order.

| | What | First |
|---|---|---|
| 1 | **Parts:** add one to an effect (from Create's starts, from words, or copied from any of the game's effects), and take one away. An effect made by Create has one part; the game's fire has seven | The test in the game ([Adding parts](testing.md#adding-parts)): passed on 2026-12-20. Built the same day ([Parts of an effect](parts.md)), its hand test not run |
| 2 | **Detail...** on each part: the other textures its material reads beside the picture. A mask that moves and breaks the picture up, distortion, and the direction of its surface, so light shows its shape | Which settings each material has, and one of each changed and seen in the game |
| 3 | **EDGEmat materials** on the parts that throw solid pieces, such as shards and debris | A test in the game: a layered material on a piece a particle throws. Then a request to EDGEmat |

**What the game's files say** (2026-12-20, every other effect: 2,191 effects, 11,777 emitters). Each emitter is drawn by a material and its shader, and the picture is one of its inputs.

| | Emitters |
|---|---|
| Fire and smoke (`blackbodyradiation.mt` alone) | 6,426 |
| The generic particle material | 971 |
| A surface material (`metal_base`), as on props | 900 |
| A layered material (`multilayered.mt`) set on the emitter itself | 2 |
| Throw solid pieces (a mesh each) in place of flat pictures | 2,024 |
| Set a moving mask (`MaskTexture`) | 1,845 |
| Set a surface direction map (`Normal`) | 1,010 |
| Set a distortion map (`Distortion`, `DistortTexture`, `Distort`) | 830 |

- The 40 meshes thrown most carry 31 `metal_base` materials and 7 layered ones, the kind EDGEmat edits.
- **Not tried:** an EDGEmat material on a particle, and what each of the three maps looks like in the game. What they do is read from their names.

### Detail: what each material reads (survey, 2027-01-02)

Every emitter of the game's 10,011 effect and particle files (44,804; 913 have no material instance of their own), by its material, with what the emitters set and what the material offers (its parameters, read from the `.mt`). Fourteen materials hold most of them:

| Material | Emitters | Drawn as | Its other textures, beside the picture | Settings that matter to a modder |
|---|---|---|---|---|
| Fire, smoke and sparks (`blackbodyradiation`) | 23,853 | Flat 13,607, streaks 8,955, meshes 470 | **A moving mask**: `MaskTexture`, with `MaskTilingAndSpeed`, `MaskIntensity`, `InvertMask` | `Temperature`, `HueShift`, `HueSpread`, `Saturation`, `LightSmoke` and `DarkSmoke` colours, `SoftAlpha`, `maxAlpha`, `ScatterPower`, `AdditiveAlphaBlend`, `DoNotApplyLighting` |
| The same, without TXAA (`blackbodyradiation_notxaa`), and a second version (`_v2`) | 783 and 522 | Mostly streaks, flat | The mask, and **distortion**: `Distort`, `TexCoordDtortScale`, `TexCoordDtortSpeed`, `DistortAmount`; `_v2` has two smoke colour pairs and depth and fresnel fades | As above |
| The generic particle (`particles_generic`) | 3,547 | Flat 1,545, meshes 692, streaks 589 | **Distortion** (`Distortion`, `DistortAmount`, scale and speed), an **alpha mask** (`AlphaMask`, `UseAlphaMask`), and the picture **scrolling** (`TexCoordScale`, `TexCoordSpeed`) | `Color`, `ColorMultiplier`, `ColorPower`, `Desaturate`, `AlphaGlobal`, `AlphaSoft`, a fresnel fade, `UseOneChannel` |
| Props' metal, on thrown pieces (`metal_base`) | 3,363 | Meshes only | `BaseColor`, `Normal`, `Roughness`, `Metalness`, `Emissive` | Their scales and biases, `EmissiveColor`, `EmissiveEV`: the EDGEmat step below |
| Lightning (`lightning_plasma`) | 1,380 | Meshes 1,365 | `TemperatureTexture`, and `DisplaceAlongUV`, which bends the bolt | Temperature and its flicker, world noise, where it touches (`ContactPoint`), 43 in all |
| Heat haze (`simple_refraction`) | 1,247 | Flat 1,074 | `Refraction`, the pattern that bends what is behind it | `RefractionStrength`, its speed and offset, `UseDepth` |
| Liquids (`transparent_liquid`) | 895 | Flat, streaks | `Normal`, `Distort`, `Mask` | `Albedo`, the scattering colours, `IOR`, `Roughness` |
| Glass shards (`glass`) | 478 | Meshes only | `Normal`, `Roughness`, `MaskTexture`, `GlassTint` | `TintColor`, `IOR`, the reflections |
| Blood (`blood_metal_base`) | 522 | Flat, streaks | `NormalAndDensity`, `VelocityMap` (a flow) | The thin and thick colours, flow strength and speed |

The rest are the Blackwall's and the screen's own (`blackwall_onscreen`, `screen_glitch`, `blackwall_dynamic`, `blackwall_horizon_cover`): for screen effects, later.

**What it means for Detail.** Fire alone is more than half of all emitters, and its one other texture is a moving mask. With the generic particle and the heat haze, three materials cover about 29,000 of the 44,804 emitters. So Detail's first slice could show, for a part of these three:
- **Fire:** the mask (a picture of the game's, one of your own, or from words), how it scrolls, how strong, inverted or not.
- **The generic particle:** distortion (its pattern, how much, how fast), the alpha mask, the picture scrolling.
- **Heat haze:** the pattern, how strong, how fast.

Each with its settings in plain words. **Not tried:** what any of these looks like changed in the game, and whether a mask or distortion turned on in an emitter that had none plays. A probe comes first, as for every feature here: one of each, changed, played.

## 3D effects: pieces that carry a picture (draft, 2026-12-29)

**The owner's idea, 2026-12-29:** a 3D shape whose parts move, with a flat effect drawn on its parts. For example, a low-poly sphere of triangles that explodes: its triangles come apart and spin off in different directions, worked out from the push of the explosion. The sphere and its triangles cannot be seen themselves. They are only places for the picture to sit on. The picture could be unwrapped from the shape, so that it fits the shape and its parts. The shape can come from anywhere, such as a simple shape made in EDGEfab. EDGEfx breaks it into some number of pieces, which then spin off into space, fall to the ground, or move in another way the modder picks.

**What the game's files say** (all 10,011 effect and particle files, 44,804 emitters, read on 2026-12-29):

| | Emitters | What it means |
|---|---|---|
| Draw each particle as a mesh, not a flat picture | 7,596 (17%) | Pieces flying in 3D are ordinary. EDGEfx already writes them (drawer type 7, [packed format](packed-format.md)) |
| Mesh emitters drawn with a flat-picture material: fire (`blackbodyradiation`) 470, lightning 1,365, the generic particle 691, hologram 264 | about 2,800 | A flat effect on 3D pieces is something the game already does |
| Mesh emitters that play a picture sheet (`TextureAnimation`) | 5,183 | The sheet's frames play on the mesh's own UVs |
| The fire material on a small curved plane that tumbles, with its sheet on it | 433 | The game's paper and cardboard scraps and confetti. **Not burning:** each of the 18 looked at has `Temperature 0`, so the fire material draws a scrap picture that does not glow; a fire that glows has 35 (`lib_fire_medium`). The plane is 9 mm across, and Size scales it up (corrected 2026-12-30) |
| Spin in 3D (5,699), gravity (4,508), drag (2,073), collision (1,428) | | Spin off, fall and land are all there. Collision comes with gravity in 1,420 of 1,428 |
| The most mesh emitters in one effect | 69 | One emitter for each piece, 20 to 70 of them, is within what the game ships |
| Kinds of item on an effect's timeline | 20 | None plays a mesh or an animation of its own. An effect cannot play a baked, animated mesh: the pieces have to be particles |

The emitter's material is drawn on the mesh in place of the mesh's own, so a piece's mesh needs no material that shows. REDbridge makes a `.mesh` from a GLB over a template (`project.import`), as EDGEfab does for props. The import keeps the GLB's x, puts its y on the game's z (up), and puts its −z on the game's y (measured by the probe, 2026-12-29).

### How EDGEfx would do it

| Step | What EDGEfx does |
|---|---|
| Shape | A GLB from EDGEfab's Desk or Library, a GLB file, or a plain shape: a low-poly sphere, cube, ring or plane |
| Break | One piece for each triangle, or a number of chunks. A piece can be a thin shell, both sides, since it only carries the picture |
| Motion | EDGEfx works out each piece's start: where it is, which way and how fast it flies, how it spins. The game's modules do the rest. **Burst:** a push from a point, slower farther away, with spin from a push off-centre, and drag. **Fall:** gravity and collision. **Into space:** no gravity, little drag. A hold at the start keeps the shape whole for a moment |
| Picture | **On each piece:** each piece carries the whole frame, as the game's paper scraps do. **Across the shape:** the shape is unwrapped, and each piece takes its part of one picture with it. For a picture from words, EDGEfx would make a guide of where the pieces sit and **Generate** draws on it (whether the drawing keeps to the guide is not known) |
| Build | One emitter for each piece, one particle each, with fixed values, not random ones, so the shape breaks the same way each time. The pieces' meshes go beside the effect |

### Not known, or not possible

- **Pieces do not hit each other.** The game has no physics between particles. A path worked out in advance might be followed through the curves of speed and turn over each particle's life. Not tried.
- **What collision hits:** the world's physics or only what is on screen. The module has a mass, a radius and a bounce, as physics does. A second kind, `DepthCollision`, is in 3 emitters.
- **One emitter for many pieces:** an emitter can name up to 5 meshes, but how it picks one is not known.
- **Adding a module:** EDGEfx keeps an emitter's count of modules as the game shipped it, since adding one is not tried in the game. The probe fits its modules into the counts the game's paper has.
- **Try in Game** carries an effect's own pictures, not its meshes. The probe's meshes go in an archive of their own, through EDGEdeck.
- **How many pieces** the game draws before it slows.

### The probe (2026-12-29)

Built by `tools/build-shatter.mjs` in the probe's folder (never in a repo). Four effects in the Desk folder **Shatter probe**, made from the game's paper scrap (`paper-2`, which does not glow: see above), with the game's medium gas fire sheet (8 by 8) over each piece's life. The 120 piece meshes are in `edgefx_shatter_probe.archive`, in EDGEdeck as `edgefx-shatter-probe-meshes` for its next deploy. Its test: [3D effects, the probe](testing.md#3d-effects-the-probe).

| | Effect | Pieces | What it asks |
|---|---|---|---|
| 1 | Sphere bursts, fire on each piece | 20 | Does it hold whole for 0.4 s, then burst into spinning burning pieces? |
| 2 | One fire across the sphere | 20 | Does one fire sit across the whole sphere, and break with it? |
| 3 | Pieces fall and land | 20 | Do the pieces fall and come to rest on the ground? |
| 4 | Eighty pieces | 80 | Does the game slow? |

**In the game, 2026-12-30 (EDGEweb's runs):** effect 1 crashed the game as it began to play. Two effects of one emitter each, to tell the meshes from the modules, drew nothing and did not crash. One of them was 9 mm wide (the curved plane at size 1), so it says nothing. The other, the game's paper drawn with a piece mesh, should have been 4 to 10 m across. That it drew nothing points at the piece meshes: REDbridge's import leaves out two vertex streams the game's particle meshes have (`DestructionIndices`, `MultilayerPaint`). Not proved. A second round of three ([testing.md](testing.md#3d-effects-the-probe), steps 7 to 9) answered it the same evening. The copy of the paper draws. The new modules draw at 0.5 m with a fire that glows (its rise was not seen, not known why). A piece mesh draws nothing at 0.1 to 0.3 m. **So a mesh made by REDbridge's import is not drawn by a particle emitter.** Asked of REDbridge as [#36](https://github.com/Edgemodders/REDbridge/issues/36): an import over a particle mesh that keeps the template's vertex layout. Built the same evening, but a piece with that layout still drew nothing. A halving found the real cause: **the probe's GLBs had no vertex colour**, so the import wrote it as zeros, with alpha 0, and the piece drew fully transparent. With a white vertex colour, a piece draws ([testing.md](testing.md#3d-effects-the-probe), steps 10 to 16). **EDGEfx's GLBs for pieces carry a white vertex colour.** #36's layout is not needed for a piece to draw (step 18). A single burning piece with the new modules draws (step 19). But the 20-piece burst crashed the game again (step 17), with the same fault as the first time. So the crash was never the meshes.

**What the game's own effects never do** (every particle system in the game's 10,011 effect and particle files, read on 2026-12-31). No particle system has more than **15 emitters**; the most mesh emitters in one is 14, and the most different meshes in one is 16. The 69-emitter hologram spreads its emitters over several systems, at most 14 in any. Both bursts that crashed had **20 emitters in one particle system**. Every effect of one emitter played. So the likely cause is a limit of about 16 emitters to a particle system. Not proved.

**The runs that tell, and what each answer means for EDGEfx** ([testing.md](testing.md#3d-effects-the-probe), steps 20 to 22, run by EDGEweb at the end of a game session, with the owner's yes of 2026-12-31):

| If | Then the cause is | EDGEfx does |
|---|---|---|
| 2, 5, 10 and 15 pieces play, and **20 split into two systems of 10** plays | Emitters to a particle system (about 16) | Puts at most 15 pieces in each particle system, and as many systems as the shape needs, as the game's hologram does. A shape of 80 triangles is 6 systems in one effect |
| 20 split crashes too, but 20 on one mesh plays | Different meshes in one effect | Keeps the number of different meshes low. A regular shape's pieces share one mesh, each piece turned to its place by its start rotation (all the triangles of an icosphere are alike). An irregular shape is broken into pieces of a few shapes, or the meshes are spread over effects |
| Something under 20 crashes | A lower limit, or something else in the pieces | Halve from there; look at the emitters that crash |

How many pieces an effect can have before it slows is still step 4's question, after the crash is solved.

**Answered in the game on 2026-12-31** (EDGEweb's run): 2, 5, 10 and 15 emitters in one particle system play. The 20 pieces split into two systems of 10 play, and burst as one sphere. 20 in one system crash, with one mesh or twenty. **So the limit is emitters to a particle system:** 15 is safe, 16 to 19 are not tried. **EDGEfx puts at most 15 pieces in each particle system**, and as many systems in the effect as the shape needs. The split burst's pieces looked like dark smoke, since they still had the paper's fire settings (`Temperature 0`). Step 23 gives them a fire that glows.

**The idea plays in the game** (step 23, passed by EDGEweb's run on 2026-12-31). A sphere of bright fire made of 20 triangles bursts, and its burning pieces fly out, turn and shrink away in about 4 s. With the fire sheet a piece in flight reads as a tongue of flame, and the triangles' seams show while the sphere is whole. **What EDGEfx needs for it, as found:**
- A white vertex colour in every piece's GLB.
- At most 15 pieces to a particle system.
- The fire's own settings on each piece (`Temperature` above 0).
- No hold made by multiplying the speed by 0 (`VelocityOverLife` with modulate). The spin can be held.
- Each piece its own emitter, with fixed values.
- REDbridge's import as it is; `layout: "template"` is not needed.

Left of the probe: fall and land (collision), and how many pieces before the game slows.

**The first slice, agreed by the owner on 2026-12-31 and built the same day:** **Shatter** in **Create** ([Shatter a shape](shatter.md)): a sphere of 20 or 80, a cube, a plane, or a GLB of up to 90 triangles; Burst, Fall or Drift; the game's fire, or a picture from words. `fx_shatter` for assistants. The pieces' meshes travel with the effect. Its hand test is [Shatter](testing.md#shatter), with the fall and the 80 pieces the probe left. Later: chunks in place of triangles, one picture across the whole shape, paths worked out in advance.

## Screen effects, later

The owner wants them too, after particles in the world. At least some of them are in the same `.effect` files, as other kinds of entry on the timeline: chromatic aberration (86 effects), exposure (74), motion blur (59), colour grading (70 entries, in two kinds), bloom (13), vignette (11) and film grain (10). Some emitters (797) also draw on the screen rather than in the world. So the same reader and timeline may serve both. Whether quickhacks and cyberware use these was **not read yet**. They get their own section and their own probe when the first slice works.

## The GPL border

NCWE is GPL and its source is read only by the owner's dedicated REDbridge session. EDGEfx is MIT.

| Allowed | Not allowed |
|---|---|
| Plain facts about the game's formats, asked of REDbridge's session ("which modules does an emitter have, and what does each number mean") | How NCWE's effect editor is built, its code, its layout, its names for things |
| REDbridge's own methods, called over its protocol | Any text or code copied from NCWE into this repo |

The design above is written from the game's files and from the other EDGE tools, not from NCWE.

## Phases

| Phase | Delivers | Needs first | Ends with |
|---|---|---|---|
| **X0** | The two probes' results written up, the packed format worked out, then the extension skeleton | The owner's agreement | P-F and P-P answered. **Done 2026-12-15** |
| **X1 Read** | Find a game effect, see its timeline and emitters, described in plain words | P-F | Any game effect opened and understood without WolvenKit |
| **X2 Change** | Check an effect first; then the plain-terms changes, a Properties view for them, Try in Game, Solo an emitter, Play on a surface. Built 2026-12-18, hand tests not run: Check (0.0.9), Try in Game, Solo and Where V looks (0.0.11). Cloning, Add to Project and the Desk, Project and Library views came first, in 0.0.3 | P-P; REDbridge writing both files; the packed copy's writer, for the modules a change touches | A blue version of a game spark effect, playing in the game from a packed mod |
| **X3 Pictures** | Two tests in the game first: a texture swapped without a restart, and the tile order of each animation mode. Then another sheet picked; a sheet from words through EDGEmat | EDGEmat's sheet output | A smoke effect with a made sheet, in the game |
| **X4 New** | An effect from nothing; emitters added and removed | X2 | |
| **X5 Use** | Hand an effect to EDGEbuilder, EDGEdirector, EDGEhack | Each tool's own request | |
| **X6 Screen effects** | To design | Its probe | |
| **Beside these** | An MCP server. **Begun 2026-12-18** in 0.0.10 with what works ([Assistants](assistants.md)): find, describe, check, the Desk, clone, add, play and stop. Change and try join it with X2 | | |

## What it needs from the other repos

Each becomes a `request` issue once the owner agrees. One was filed, EDGEbuilder's, and is done.

| Repo | Need |
|---|---|
| REDbridge | Nothing for P-F: its file methods read and write both kinds. The packed copy's writer can be EDGEfx's own code, worked out from the game's files |
| REDnode | Nothing for P-P: it plays, stops and swaps effects with what it has. A handle from the effects system called directly is lost at once; the game's own script operation keeps it, so EDGEfx plays through that |
| EDGEmat | Nothing for a frame sheet: its core package draws the picture, and EDGEfx makes a sheet of it. Later, the emitter's material opened in EDGEmat from EDGEfx |
| REDcode | The Project view convention; packing; perhaps the 3D view for a sketch later |
| EDGEbuilder | An `effect` kind in the Library's shared rules: done 2026-12-15 ([#16](https://github.com/Edgemodders/EDGEbuilder/issues/16)); later, placing an effect in a scene |
| EDGEweb | A dashboard entry (code `FX`), then a card, a platform section and a wiki section at the first release |

## Settled with the owner

The owner said yes to all of these on 2026-12-15: the first four before the probe, the last one after it.

| Question | Answer |
|---|---|
| May the two probes run first, before any editor is built? | Yes, from EDGEfx's own session |
| Does EDGEmat make the picture sheets, or does EDGEfx call the image service itself? | EDGEmat: one place for keys, spending questions and texture import |
| Is a Desk wanted, as EDGEfab and EDGEhack have? | Yes |
| Which effects first for the plain-terms changes? | Sparks, smoke, fire and steam from `base\fx\_library\`, starting with a small impact spark the game has in red and in blue |
| The phases X0 to X6 and their order | As listed above, with the packed format first |

## Still open

| Question | Settled by |
|---|---|
| How events and collision are written, and how modules are added and removed | Reading the game's files, checked against the game's own. Needed for X4 |
| Does ending an effect softly look different from stopping it? | One look at the steam, when it matters |
