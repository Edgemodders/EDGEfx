---
title: Tests
---

# EDGEfx: tests

The two probes in [the design](design.md) came first, then the skeleton of the extension.

| Test | Where | Result |
|---|---|---|
| [X1: find, read and play](#x1-find-read-and-play) | In VS Code and in the game | Pass. Steps 1 to 7 by script on 0.0.3 (2026-12-15), their two looks a yes from the owner (2026-12-16). Steps 8 to 13, in the game, by the owner on 0.0.13 (2026-12-19) |
| [The Desk, Project and Library views](#the-desk-project-and-library-views) | In VS Code | Pass. Steps 1 to 12 by script on 0.0.3 and 0.0.5 (2026-12-15 and 16); the looks, and the removing to the Recycle Bin, by the owner (2026-12-16 and 19, on 0.0.22). **Use the game path** made an `edgefx` folder for a copy: by the effect it came from since 0.0.23 |
| [The game's own, replaced: muzzle flashes](#the-games-own-replaced-muzzle-flashes) | In the game | Pass, 2026-12-20, on 0.0.30, the owner's run: "Sitting 12 worked". The game plays an effect put in place of its own |
| [With the real REDcode, in a clean VS Code](#with-the-real-redcode-in-a-clean-vs-code) | In a VS Code of its own, by script | Pass, 2026-12-19, on 0.0.30: 13 of 13 |
| [Install App](#install-app) | In VS Code and in the game | Pass, 2026-12-20, on 0.0.30, the owner's run: "Sitting 14 worked". The log shows the installed app starting by itself and playing |
| [Three small ones before the first release](#before-the-first-release-three-small-ones) | In VS Code and in the game | Steps 1 to 3 pass, 2026-12-20, on 0.0.30, the owner's run. Step 4, the report: no, a modder would not follow it. Written anew in 0.0.31, with **Fix**: below |
| [Game Tab](#game-tab) | In VS Code and in the game | Pass, 2026-12-20, the owner's run, on their laptop: "Sitting 16 all worked" |
| [The report, and Fix](#the-report-and-fix) | In VS Code | Pass, 2026-12-20, the owner's run: "Sitting test 15 all worked" |
| [Parts, on the page](#parts-on-the-page) | In VS Code and in the game | **Pass**, all 7 steps, passed by EDGEweb's runs in the game (2026-12-28 to 30; step 7, `fx_parts`, on 92bc695) |
| [Play Live, lit in any theme](#play-live-lit-in-any-theme) | In VS Code and in the game | **Pass**, all 4 steps, passed by EDGEweb's run in the game on 589e164 (2026-12-28) |
| [Shatter](#shatter) | In VS Code and in the game | **Pass**, all 10 steps, passed by EDGEweb's runs in the game on 893620f and 9654012 (2026-12-31) |
| [Plays in a granted test session](#plays-in-a-granted-test-session-the-split-of-fx_play) | In the game, by an assistant | **Pass**, steps 1 to 3, passed by EDGEweb's run on 92bc695 with REDnode 0.107.0 (2026-12-30); step 4 is REDnode's own rule |
| [The wiki's book in the side bar's header](#the-wikis-book-in-the-side-bars-header) | In EDGEkit | Built 2026-12-22 (0.1.1). Waits on EDGEkit's next release, which shows that menu |
| [Search and Filter](#search-and-filter) | In VS Code | Built 2026-12-20 (0.1.1). On screen, 2026-12-21, EDGEweb's run on 1de97b4: 44 as expected; the header is cut while the pointer is on Effects with both on (the owner's question for every tool) |
| [Adding parts](#adding-parts) | In the game | Pass, 2026-12-20, the owner's run: "Sitting 11 all worked". Parts added either way play, one can start later, a light can be added, and parts can be taken away |
| [A sheet from words, the trial](#a-sheet-from-words-the-trial) | On the PC, then in the game | Pass, 2026-12-19, the owner's run: "Sitting 8 all worked". The log shows all five played |
| [Create, and From Words](#create-and-from-words) | In VS Code and in the game | Pass, 2026-12-19, on 0.0.29, the owner's run: "Sitting 9 and 10 both worked". The plain starts, the loop and rising among them, play in the game |
| [Another picture](#another-picture) | In VS Code and in the game | Pass, 2026-12-19, on 0.0.25, the owner's run: a sheet of the game's and an image of their own both show. On 0.0.24 the effect's page could not show one's own image |
| [Picture sheets in the game](#picture-sheets-in-the-game) | In the game | Pass, 2026-12-19, on 0.2.0, the owner's run: both questions answered, in 72 pictures. The first run, on 0.1.0, drew nothing, the test's own fault |
| [Change an effect](#change-an-effect) | In VS Code and in the game | Pass, 2026-12-19, on 0.0.17, the owner's run: size, how many, hue and life all show in the game |
| [The colour wheel, a new name and the report](#the-colour-wheel-a-new-name-and-the-report) | In VS Code and in the game | Pass, 2026-12-19, on 0.0.18, the owner's run: "5b all worked" |
| [The light, and the Blackwall's colours](#the-light-and-the-blackwalls-colours) | In the game | Pass, 2026-12-19, on 0.0.19, the owner's run: "5c all worked" |
| [In place of the game's own, a group, and tabs that come back](#in-place-of-the-games-own-a-group-and-tabs-that-come-back) | In VS Code and in the game | Steps 1 to 4 pass, 2026-12-19, on 0.0.20, the owner's run. Steps 5 to 7, in the game, are put off by the owner and hold nothing up |
| [Where a group goes, and folders on the Desk](#where-a-group-goes-and-folders-on-the-desk) | In VS Code | Pass, 2026-12-19, on 0.0.21, the owner's run: "5e all worked" |
| [Try in Game, Solo and Where V looks](#try-in-game-solo-and-where-v-looks) | In the game | Pass, 2026-12-19, on 0.0.17, the owner's run: on the wall where V looks, one part alone, and the whole copy after it. On 0.0.13 the first and the last had failed |
| [One part alone, in pictures](#one-part-alone-in-pictures) | In the game | Run 2026-12-19: **one part alone works**. Whether a swap shows the new version is likely from the pictures, not certain |
| [The page's buttons](#the-pages-buttons) | In VS Code | The owner on 0.0.15, 2026-12-19: "The buttons look good." A faster blink and no inner shadow, at their word, in 0.0.16; one quick flash on the click and no working state, in 0.0.17. **Pass**, 2026-12-19: "the click feels right" |
| [Assistants (MCP)](#assistants-mcp) | With Claude Code | Pass for nine tools, 2026-12-19, the owner's run: "Sitting 6 all worked", and the game's log shows the assistant's play. `fx_create`, added in 0.0.27, passed on 0.0.29, and `fx_picture` in the three small ones on 2026-12-20 (step 3) |
| [Check the packed copy](#check-the-packed-copy) | In VS Code | Pass. Steps 1 to 3 by script, in EDGEweb's nightly run of 2026-12-19 on 0.0.30. Step 4, the report's words, was a no on that build; written anew, and a yes from the owner on 2026-12-20 |
| [Signs in the air: a line that stays where the effect has been](#signs-in-the-air) | In the game | Pass: the shapes and V's hand on 0.2.0 (2026-12-17), lifting the pen and the 2 s line on 0.3.0 (2026-12-19). The owner's clip on the fingertip: built 2026-12-24, not run |
| [P-F, files: written back with nothing lost](#p-f-files-written-back-with-nothing-lost) | Files only | Pass, 2026-12-15 |
| [P-F, play: a changed effect plays changed](#p-f-play-and-p-p-the-probe-in-the-game) | In the game | Pass for one spark, 2026-12-15. The game plays the packed copy |
| The skeleton, 0.0.1: installs, and its side bar opens | In a VS Code of its own, by script | Pass, 2026-12-15, VS Code 1.150.0: 6 of 6 checks |
| [The packed copy, written from the modules](packed-format.md) | Files only | 98.6% of the game's 44,804 emitters, 2026-12-17; the settings beside it, 96% to 100% each. Run `tools/probes/packed-check.mjs` |
| [P-F, play: ten effects of different kinds](#p-f-play-ten-effects) | In the game | Pass, 2026-12-15, but for two looks: the flies were seen and not compared, and "End softly" looked like "Stop at once" on the fire |
| [P-P: a changed effect plays after a swap, with no restart](#p-f-play-and-p-p-the-probe-in-the-game) | In the game | Pass, 2026-12-15. Stopping an effect that loops passed the same day, with the ten effects |

This page also holds the hand tests, as in the other Edgemodders repos: one section per test with its build, a "Before:" line and numbered steps (Do / Should see). A step whose result is a look is marked **Look:** with one yes or no question naming what to look at.

## X1: find, read and play

**Build:** EDGEfx 0.0.5 (`npm run package`). What steps 8 to 13 test is the same since 0.0.2. With the app EDGEfx 0.1.0 for REDnode inside it.

**By script, 2026-12-15, on 0.0.2:** `npm run smoke`, in a VS Code 1.151.0 of its own, with the real game files and stand-ins for REDcode and for the running game: pass, 13 of 13 checks. Besides, the page was made for all 4,382 effects of game 2.51 without an error, and 15 of 15 picture sheets tried could be read. **Not tried by script:** the real REDcode, and the app in the real game.

**Steps 1 to 7, 2026-12-15, run by EDGEweb's session by script on 0.0.3:** all as expected, with the real REDcode (0.10.13, in a trial EDGEkit 1.143.2) and REDbridge 0.23.0. The list was read in 23.7 s. Installed from the command line, not from the menu as step 1 says. The owner judged the looks from pictures on 2026-12-16, on EDGEweb's results page: step 4, "Looks fine"; step 6, "It looks fine for now". What the run showed was then changed in 0.0.4: `lib fire medium` found 13 effects, 9 of them only because "lib" also begins Phantom "Liberty", and finds 4 now; and a search that leaves 60 effects or fewer opens all its groups, where the largest stayed shut.

**Steps 8 to 13, 2026-12-19, the owner's run on 0.0.13, with the app 0.2.0:** "Sitting 1 all works." The app's log has 15 plays: the fire, an effect that ends and starts again every 4 s, and others after it, one taking the place of the next. The real REDcode (0.10.19) and the real game, for the first time. One thing the steps left unclear: the Mod Manager also lists the probes' apps, so "EDGEfx" is one of five names there.

**Before:** VS Code with REDcode, which knows the game folder. For steps 8 to 13: the game with REDnode 0.78.1 or later and Codeware, a save loaded, V somewhere open.

| | Do | Should see |
|---|---|---|
| 1 | In VS Code: Extensions, `...`, **Install from VSIX...**, pick `E:\Modding\Cyberpunk 2077\EDGEfx\edgefx-0.0.5.vsix` | EDGEfx installed, and its icon (a burst of sparks) in the bar at the side |
| 2 | Click the icon | A message that EDGEfx reads the game's effects, with a count, for about 20 seconds; then kinds with numbers, from Explosions 195 to Other 600 |
| 3 | Reload the window and click the icon again | The list at once, with no reading |
| 4 | Press the magnifying glass, type `looping steam with sound`, press Enter | Fewer effects, steam among them. **Look:** are these what you would expect from those words? |
| 5 | Press **Show All Effects** (the icon beside the glass). Find `lib fire medium` and click `lib_fire_medium` | Its page: a light and particles on the timeline, 7 emitters, sheets of 8 by 8 pictures |
| 6 | Read the first three emitters | **Look:** would somebody who does not mod understand these sentences? |
| 7 | Click two or three other effects | The same page shows each in turn |
| 8 | On any page press **Play Live** | A message that EDGEfx's app is not running in the game, with **Install App** (since 0.0.30; **Copy the App's Folder** before) |
| 9 | In the game, add the copied folder to REDnode's Development folders, and switch **EDGEfx** on in the Mod Manager | **EDGEfx** in the Mod Manager, marked **DEV** |
| 10 | Open `lib_fire_medium` and press **Play Live** | In the game, REDnode's **Editor request** window asks. Press **Allow**. **Look:** does a fire burn about 4 m in front of V? |
| 11 | Press **Stop** | **Look:** is the fire gone? |
| 12 | Set **Metres ahead of V** to 8 and play it again. Then press the play button beside another effect in the list | **Look:** was the fire farther away, and did the other effect take its place? |
| 13 | Play an effect without "loops" beside its name, such as `dest_paper_document` (under Breaking things) | **Look:** does it play again and again until you press **Stop**? |

## The Desk, Project and Library views

**Build:** EDGEfx 0.0.5 (`edgefx-0.0.5.vsix`, from `npm run package`). Since 0.0.3, which the steps below were run on: shorter texts in the empty Desk and Library, and **Add to Library** shows (steps 10 to 13).

**By EDGEfx's own scripts, 2026-12-15:**

| Check | Result |
|---|---|
| `npm run smoke`, in a VS Code 1.151.0 of its own, with the real game files and REDbridge 0.23.0, and stand-ins for REDcode and the running game. It clones an effect, adds it to a project and to a Library of its own, and refreshes the project from there. The Library part was switched on for the test only until 0.0.5 | Pass, 32 of 32 |
| `tools/probes/clone-check.mjs`: each of the game's 4,382 effects cloned, read back and compared | 4,380 the same. In 2, two emitters share one drawer object, which REDbridge writes twice with the same values; it does so too when the effect is not changed |

**All 9 steps, 2026-12-15, run by EDGEweb's session by script on 0.0.3:** as expected, with the real REDcode (0.10.13, in a trial EDGEkit 1.143.2) and REDbridge 0.23.0. Step 8 was stopped at its questions with **Cancel**, since the Recycle Bin is the owner's own. The owner judged step 1's look from a picture on 2026-12-16, on EDGEweb's results page: "Yes".

**Steps 10 to 12, 2026-12-16, run by EDGEweb's session by script on 0.0.5:** as expected, with the real REDcode (0.10.13) and REDbridge 0.23.0, on a scratch Desk, Library and project. Besides the steps, **Add to Library** again made version 2, the Project view said the Library has a newer one, and **Refresh from Library** took it. Step 13 was left out, since the Recycle Bin is the owner's own. The run showed two small things, changed in 0.0.6: the message after a refresh was the same as after Add to Project, and the empty Library's link was cut off in a 300 px side bar.

**Before:** EDGEfx installed, as in X1's steps 1 and 2. A REDcode project you can put a test file in. The game is not needed.

| | Do | Should see |
|---|---|---|
| 1 | Click EDGEfx's icon | **Desk**, **Project**, **Library** and **Effects**, from top to bottom. **Look:** do they look and act like the same views in the other EDGE tools? |
| 2 | In Effects, find `lib fire medium`. Point at `lib_fire_medium`, press the plus, type `Test Fire` and press Enter | **Test Fire** on the Desk, and its page open: "Fire · On the Desk", 7 emitters, and no Play button |
| 3 | With no project open, look at the Project view. Then open a project in REDcode | First "No REDcode project is open", then the project's name beside **Project** |
| 4 | On the Desk, point at **Test Fire** and press **Add to Project** | `test_fire` in the Project view, and a message with its path, under the mod's name |
| 5 | Press **Show in REDcode** in that message | The file selected in REDcode's own Project view |
| 6 | Press **Add to Project** on **Test Fire** again | A question whether to replace it. Press **Cancel** |
| 7 | Right-click **Test Fire**, **Duplicate...**, press Enter | **Test Fire copy** on top of the Desk |
| 8 | Remove `test_fire` from the Project view, and both effects from the Desk, with the bin beside each | A question each time, then they are gone, and in the Recycle Bin |
| 9 | On 0.0.3 only: read the Library view | It says EDGEfx cannot add to the Library yet. There was no **Add to Library** on the Desk |
| 10 | Clone `lib_fire_medium` to the Desk as `Test Fire` again. Point at it and press **Add to Library** | A list of the Library's folders, or first where the Library should go when there is none. Pick one |
| 11 | Pick **In that folder** | **Test Fire** in the Library view, under that folder, with `v1` |
| 12 | In the Library view, point at **Test Fire** and press **Add to Project** | `test_fire` in the Project view. The project's `source/library.json` names it, with version 1 |
| 13 | Remove **Test Fire** from the Library with the bin beside it, then from the project and the Desk | A question each time, then they are gone |

## Another picture

**Build:** EDGEfx 0.0.25.

**What the game's files say, 2026-12-19:** of 23,442 emitters, 14,261 draw from a sheet of more than one picture, and nine in ten of those with a fire, smoke or spark material. These read a sheet's red as fire, its green as what light catches and its alpha as the shape (from the setting's name, `FireScatterAlpha`, and the sheets themselves; an image made that way showed as it should in the game on 2026-12-19), and share 150 textures. A sheet with no alpha comes with a switch, `NoAlphaOnTexture`, so EDGEfx sets the switch with the sheet, as most of the game's emitters have it.

**An image of one's own** becomes a texture beside the effect (`<effect>_picture.xbm`), at the nearest size the game uses, and goes along to a project, the Library, a new name or the game. For a fire, smoke or spark material its brightness is taken for both fire and light, and its alpha for the shape; with nothing clear in it, the dark is clear.

**By script, 2026-12-19:** 101 unit tests; `tools/probes/picture-check.mjs` over 176 effects: 901 emitters with a picture, 894 given another sheet in each way of playing, none broken, 7 left as they were with their reasons; `npm run smoke`, 75 of 75, picks a sheet from the gallery and an image from disk, saves and plays both, and sees the texture follow a rename.

**The owner's run, 2026-12-19, on 0.0.24 and 0.0.25:** "Sitting 7 all worked".

| | Do | Should see |
|---|---|---|
| 1 | Clone `lib_fire_medium` to the Desk as `Picture Fire`. The first time, EDGEfx reads the game's effects once more | Its page, with **Picture...** on each emitter |
| 2 | On the third emitter, **fire_area_sucked**, press **Picture...** | A gallery beside the page, its sheets filling in, and the one it has now playing on top |
| 3 | Click `fx_smoke_puff_8x8`, then **Save and Play** | **Look:** are there puffs among the flames that were not there before? |
| 4 | Press **Play This** on that emitter | **Look:** is it puffs alone? |
| 5 | On the sixth emitter, **fire_lick**, press **Picture...**, then **Use an Image of Your Own...**: any picture with a clear shape on black or on nothing. Set **Plays** to **one picture, at random**, **Save**, then press **Play This** on **fire_lick**. (Not fire_area_sucked, as first written: it draws its picture as streaks, at 5% strength) | **Look:** can you make out your picture, in the fire's colours? |
| 6 | **Add to Project**, then open the mod's `fx` folder | `picture_fire.effect` and `picture_fire_picture.xbm` |

## Parts, on the page

**Build:** EDGEfx 0.1.1, not in the first release. [Parts of an effect](parts.md) says what it does. Agreed by the owner on 2026-12-20.

**By script, 2026-12-20:**

- 115 unit tests.
- `tools/probes/parts-check.mjs` over 626 of the game's effects: a part and a light added, moved and taken away, then every other part taken away one at a time. 6,100 steps right, none wrong; 60 written and read back the same.
- `npm run smoke`, 103 of 103, and the MCP server's, with `fx_parts`: one emitter of another effect added, one that starts later with a picture of its own, a light, a new start, and one taken away.

**Reviewed, 2026-12-20, before it went to `main`:** twelve findings, all fixed: a handle defined twice after a removal, in a rare shape of effect; a part's length lost when it was moved in a loop; an effect that plays once that only grew; an item in a group of tracks left in the file; a system played twice that moved only once; two saves of one file at once; Remove on an out-of-date page; a picture paid for before the game folder was refused; and four smaller ones (`fx_parts` said a cost when nothing was drawn, and a name it had not given; two places in the docs still counted eleven tools, or six that ask first). The first seven each have a unit test that failed before the fix.

Six more rounds reviewed the fixes themselves, until one found nothing (the seventh). What they found, all fixed: putting a part back after a removal could write a reference before the part it points at, which the game's reader refuses (now one walk in the file's order, and the tests and the probe check that order); the file's write time could not tell whether a page was current, since REDbridge sets it about 1.7 s after a save (a page now sends what the effect was made of, and each timeline item's own id, told apart by its particle system where the game gives several one id, as the mono-disc impacts do); lengths in a loop and in an effect that plays once (a part keeps its length, one too long for the rest of the loop runs to its end, an effect whose parts already ran past its end keeps its length, so a move there and back is exact); an effect could be emptied by taking its light after its last emitter; a game part ending just short of its loop could not stay where it was; a start typed during a Remove, or a Remove cancelled, left the page wrong.

Then, on the merged code: 128 unit tests; the probe over 626 of the game's effects, 6,095 steps right, none wrong, 60 written and read back the same (moves that would run past a loop are refused, with the range that would do); `npm run smoke`, 103 of 103; the MCP server's test.

**On screen, 2026-12-28, EDGEweb's run** on a74091b in EDGEkit 1.143.4, no game: the editor half of test 1, without Play Live: steps 1 to 3 and 5 (a part from the game's sparks at 0, a rising part at 1, a purple light, Starts at moved to 1.5) as expected; step 6, Remove asks first, Cancel keeps it, Remove takes it away, the other Remove buttons grey out, as expected; **not as expected, 3 times of 3:** the Starts at boxes were off while it asked but did not look it. Fixed after (a box that cannot be used is faded as a button is), not yet seen on screen. Step 4 (From Words, about $0.11) waits for EDGEweb's nightly run. The looks in the game, step 7 and test 2 stay the owner's.

**EDGEweb's nightly run, 2026-12-28, on 589e164** in EDGEkit, the page without Play Live (it asks at the desk, and the owner was away): parts added, moved and removed as the steps say. Step 4's picture was drawn on the owner's OpenAI key (about $0.11, their yes for the night) and added at 0.5 s, named "ring lightning closing itself": a clear ring of lightning growing out from a point and fading by about its 44th picture, the sheet's last two rows empty, so it opens more than it closes on itself (what the image service drew, not a fault of the part). Step 6 as expected now: Remove asks first, and every other Remove and Starts at box is faded while it asks; Cancel keeps the part. Its answer is on the page (handoffs/FX30-1-r1): steps 1 to 6 not run in the game, step 7 the owner's. Still open: the looks in the game (steps 1 to 6 with Play Live), step 7, and test 2.

**EDGEweb's run in the game, the same night, on 589e164** (the owner's test session; Play Live from a trial editor's page): **test 2, Play Live lit, passed by EDGEweb's run**, all four steps. Test 1: steps 2 to 6 as expected. **Step 1 unsure:** `sparks_main_cone` played as a streak of a few centimetres behind the burst, no sparks visibly flying. That is the part as the game has it, not a loss in the copy (Parts copies a part whole; the probe over 626 of the game's effects): 12 sparks of a few millimetres, living at most 0.175 s. The step now takes `lib_sparks_welding_big_01`'s `sparks_long_lifetime` (40 sparks living up to 2 s, thrown out from a ball 80 cm across). Seen beside it: **Play This** also showed the effect's light. That is how it works (the others make no particles; lights and sounds still play), and the page now says so. And EDGEfactory's Change effect turned a fire red into pink and blue into cyan: EDGEfx's turn for a fire took its heat to be at hue 0.07, where the game's own red fires (0.95 to 0.97) put it near 0.04, so every colour went 0.03 round the wheel too far. Fixed after (0.04, its unit test now asking for the game's own red), not yet seen in the game.

**EDGEweb's run in the game on f911039**, the same night: **step 1 passed** with `sparks_long_lifetime` (bright orange sparks fly up and out of the burst each time). So steps 1 to 6 of test 1 are passed by EDGEweb's runs; step 7, with the owner's own Claude Code, is left. **Red on a fire now plays red** (EDGEfactory's Change effect, red and orange-red flames, a red light; pink on 589e164). **Blue still leans to turquoise and cyan** in the flames, though its light is blue: the game does not turn a fire's hue evenly, so one offset cannot fit red and blue. Five copies of `lib_fire_medium` at turns 0.58 to 0.74 (the probe's `tools/build-blue.mjs`, Desk folder Blue calibration) are for finding the turn that plays blue.

**The turns measured in the game**, EDGEweb, 2026-12-29, the middle hue of the bright flames of `lib_fire_medium` at each turn, the same view each time: 0.58 cyan 192; 0.60 199; 0.61 light blue 203; 0.62 blue 208; 0.63 blue 229; 0.64 indigo 268; 0.66 violet 286; 0.70 purple 305; 0.74 magenta 311. Steep from 0.62 on. A fire's colour now takes its turn from these points, red's 0.96 and a guessed green (9739d52, bae0064). **Blue on a fire, as expected, EDGEweb's run on 9739d52:** EDGEfactory's Change effect, Blue, size 2, on `fire_medium`: blue flames (hue 199 / 207 / 219 at 10 % / middle / 90 %, 59 % between 205 and 240, 1 % over 250) and a blue light. The hottest parts show pale pink to violet in patches, like a flame's core: a matter of taste, left as it is.

**Before:** the F5 window with EDGEfx 0.1.1, and the game with EDGEfx's app. Step 4 costs about $0.11 at OpenAI.

| | Do | Should see |
|---|---|---|
| 1 | Open your purple burst on the Desk. Under **Parts** press **Add Part...**, **From One of the Game's Effects...**, `lib_sparks_welding_big_01`, its **sparks_long_lifetime**, and start at `0`. Then **Play Live** | **Look:** do sparks fly out of the burst? (Until 2026-12-29 this step took `lib_sparks_impact_small_02`'s `sparks_main_cone`: 12 sparks of a few millimetres living at most 0.175 s, too small to see flying, as EDGEweb's run found) |
| 2 | **Add Part...**, **Rising, again and again**, White, start at `1`. **Play Live** | **Look:** does smoke rise a second after the burst? |
| 3 | **Add Light...**, Purple, `0`. **Play Live** | **Look:** does the burst light what is around it, in purple? |
| 4 | **Add Part...**, **From Words...**, `a ring of lightning closing on itself`, One burst, Cyan, `0.5`. **Play Live** | **Look:** is the ring there, half a second in? |
| 5 | Set **Starts at** of the ring to `1.5`, and **Play Live** | **Look:** does it come later? |
| 6 | **Remove** on the smoke, and **Play Live** | It asks first. **Look:** is the smoke gone, and the rest as it was? |
| 7 | Ask Claude Code: "Add the sparks of a small explosion to my purple burst, starting at 0.3 seconds, and play it." | It asks you first. **Look:** are they there? |

**Step 7 passed by EDGEweb's run**, 2026-12-30 at 20:04 (REDnode 0.107.0, app 0.2.3, the server built at 92bc695, on a scratch copy of the Desk). `fx_parts` added `lib_explosion_small_01`'s `sparks_main` at 0.3 s to "Orange Magic Burst" ("Plays once, for 2.5 s, with 2 emitters"). It played through `fx_pack`, `edgefx__swap` and `edgefx__play`: in three pictures from about 0.4 s on, small orange-red sparks fly out of the burst to all sides and down to the pavement, and none before 0.3 s. The "asks you first" half is the server's ask-first mark, which `npm run smoke:mcp` checks; Claude Code's own prompt was not seen. **So Parts, on the page, is passed: steps 1 to 6 and 7 by EDGEweb's runs.**

## The wiki's book in the side bar's header

**Build:** EDGEfx 0.1.1. The owner's idea, passed on by EDGEweb from EDGEkit's session on 2026-12-22: a book in each EDGE tool's top side bar header opens the tool's wiki front page. The command `edgefx.openWiki` ("Open the EDGEfx Wiki") sits in `viewContainer/title`, a proposed menu that EDGEkit's next release (its main, 6b5845e) allows for the EDGE tools, each in its own header only. No `enabledApiProposals`, so publishing is unchanged. VS Code does not show that book and calls the entry an error of the extension: a notification at every start under F5 (the owner, in REDcode, 2026-12-24), a line in the log and on the Runtime Status page for an installed copy. So since 2026-12-24 VS Code never sees it: the entry is not in the source, and only the copy for EDGEkit gets it (`tools/package-extension.mjs`, run by `npm run package`: EDGEkit's local builds and Open VSX). The Marketplace, GitHub and Nexus get the plain copy. The same as REDcode ca5ec7a, at the owner's word to EDGEweb for the ten tools with the entry. Every book, this one and each view's, opens its page in the editor's own browser in a tab (`workbench.action.browser.open`; the owner's word to EDGEkit, 2026-12-22), else in VS Code's Simple Browser (`simpleBrowser.show`, still a tab: EDGEhack's way), and in the system browser only where the editor has neither. EDGEhack's run of the same on 2026-12-22 (VS Code 1.151.1) opened its pages in tabs.

**If a book seems to do nothing**, look in the renderer log (Developer: Show Logs, Window) for "Extension host ... is unresponsive" before counting a failure: in EDGEhack's run the first click only showed "Activating Extension" while the host hung for about a minute, and a second click worked. Developer: Show Running Extensions names the slow one.

**Before:** an EDGEkit build with 6b5845e (ask EDGEkit's session for one until its release), and EDGEfx installed in it from the `.vsix` that `npm run package` writes into the repo root. EDGEfx from the F5 window does not show the header's book.

| | Do | Should see |
|---|---|---|
| 1 | Open EDGEfx's side bar | A book at the top, in the header beside EDGEfx's name, beside the **...** |
| 2 | Point at it | **Open the EDGEfx Wiki** |
| 3 | Press it | A tab of the editor opens https://edgemodders.ai/wiki/edgefx/, with its own **Open in External Browser** |
| 4 | Press the book on the **Desk** view | Its page opens in a tab too, at The Desk |

## Search and Filter

**Build:** EDGEfx 0.1.1. The rule for every EDGE tool's side bar views (EDGEweb's CLAUDE.md, Conventions, "Search and Filter"; the owner's word, 2026-12-20, and on 2026-12-23 one Clear button with the clear-all icon for every Clear, the filter's first): Search decides what is in a view, Filter narrows whatever it shows. **Find an Effect** became **Search...** and **Show All Effects** **Clear the Search**; every view has **Filter...** and **Clear the Filter**.

**By script, 2026-12-20:** 129 unit tests, among them the filter's own; `npm run smoke` presses Search..., Filter... and Clear the Filter on Effects, and Filter... and Clear the Filter on the Desk with a folder.

**On screen, 2026-12-21, EDGEweb's nightly run** on 1de97b4 in EDGEkit, with a scratch Desk, project and Library: 44 things as expected, every step below among them, with words in either order, part of a word, a folder's name, fold and unfold and Refresh with a filter on. Not as expected: with a search and a filter both on, the nine buttons on Effects' title cut its header while the pointer or the focus is on the view (the whole text is in its tooltip). Six other tools met the same; whether the state goes on a line above the rows is the owner's question. From its smaller points, fixed after: **Clear the Search** now stands beside **Search...**; the search's empty line names **Clear the Search**; Desk, Project and Library give the filter's count in their header, as Effects does; a Desk folder a filter hid comes back open if it was (VS Code forgets a row's state once it is gone, so the Desk keeps it). Then `npm run smoke`, 111 of 111, on efccda6.

**On screen, 2026-12-24, EDGEweb's nightly run** in EDGEkit on the packaged 1a5c0f6 (with the header book put in by packaging, `edgefx-0.1.1.vsix`, sha256 03454c2e...). As expected: the empty search's line; the counts in the Desk's, Project's and Library's headers, 0 among them; one Clear button on Effects (the filter's first, then the search's, in the same place) and on the other views; the header's book and the Desk's book (the four steps of the next section); a Desk folder opened by hand that the filter hid comes back open, and one folded by hand comes back folded. **Not as expected, 3 runs of 3:** a folder folded by hand that the filter keeps (it holds a hit) was opened by the filter and stayed open after **Clear the Filter**. The filter opened it with `reveal`, and VS Code's expand event then counted it as opened by hand. Fixed after: such a folder has a row of its own while the filter is on, shown open, and its own row comes back folded. Smaller points, fixed after: at 460 px the empty search's line was cut before **Clear the Search**, which now comes first; the Desk's book opened its heading under the docs site's sticky bar, which wraps in a narrow tab (the page now measures the bar). Then 130 unit tests and `npm run smoke`, all passed.

**On screen, the same night, EDGEweb's rerun** on that fix (`edgefx-0.1.1.vsix`, sha256 c7762d14..., from 1a5c0f6 with the changes not yet committed): a folder folded by hand that the filter keeps shows open with its hit, and is folded again after **Clear the Filter**, five times of five, and the same after the filter's words were changed. One Clear button and the Desk header's counts as expected. **Not readable at 300 px:** the empty search's line was cut inside "Clear the Search" (at 460 px it read; the hover had the whole line). Changed after, **not seen on screen**: the line now begins with **Clear the Search:** and then says no effect has all those words. The owner's answers of 2026-12-25 (through EDGEweb): a row folded by hand while a filter is on stays as left, folded, in every tool, as EDGEfx does; and the funnel is filled while a filter is on (`$(filter-filled)`, a second command per view, `filterChange`, as EDGEdeck has), for every tool. Taken in after; `npm run smoke` checks the filled funnel on Effects (steps 3 and 4 below). EDGEweb then read in `src/workViews.ts` that a folder open before the filter and folded under it opened again when the words changed. The owner's rule, settled the same day for every tool: a row folded while filtering stays folded, even when the filter's words change or it is cleared, until a new filter finds something inside it. Built after: the Desk remembers folds made under the filter until the Clear, and works out which folders the filter opens at each change of words, leaving those out. `npm run smoke` checks it on the Desk, all passed on the first run: the folder, open before the filter, folded by hand; still folded with other words that keep it, and with words that hide it; folded after the Clear; opened by the next filter that finds something in it; folded again after that filter's Clear. Not seen on screen.

**The owner's answers of 2026-12-26 (through EDGEweb), built after, not seen on screen:** the full state on a line above the rows in every view (`Search "lib fire medium": 4 found · Filter "badlands": 1 of 4`), and a short word in the header (`search · filter`), in EDGEhack's words. `npm run smoke` checks the line and the header on Effects and the Desk; all passed on the first run, 131 unit tests. And the keyboard's cyan ring has square corners, as in the other tools: EDGEfx's buttons had a 2 px radius, which the ring followed; they are square now (not checked by script).

**On screen, 2026-12-28, EDGEweb's run** on a74091b in EDGEkit 1.143.4 (REDcode 9616ed3, no game): the eight steps sent on 12-27 (filled funnel, state line, folds on the Desk, the empty search's line, the square ring, the Desk's book) all as expected. Not as expected, the rule's other views: in the **Library**, a folder folded before a filter stayed folded when the filter found something in it, so the hit was hidden (the fold handling was the Desk's only); in **Effects**, a kind folded under a filter opened again when the words changed (each word gave it new rows); **Clear the Filter** was not in the Command Palette, which the rule keeps; steps 2 and 3 here still quoted the header's old words. The Desk's book in a tab about 380 px wide opened its heading partly under the docs site's bar (the jump came before the fonts, which wrap the bar once more). Fixed after, not yet seen on screen: the Library keeps its own folds and a filter opens the folded folders its matches are in, as on the Desk; Effects gives each filter its own rows from when it comes on to its Clear, so a fold under it holds as the words change and after the Clear; **Clear the Filter** shows in the Command Palette while its view's filter is on (each view's has the same name); the docs page measures and goes to its heading again once the fonts are in.

**On screen, the same day, EDGEweb's rerun** on 7d4e33b: as expected, the Library's folds, Fire staying folded under changed words and after the Clear (with and without a search), the palette's Clear the Filter (its rows read the same in each view), the faded Starts at, Cursor's row, the docs page in a 374 px tab, steps 2 and 3. **Not as expected, Effects only:** a kind folded under one filter and opened by a new one stayed open at that filter's Clear (2 of 2); rows nobody touched under a filter did not go back to how they were (5 of 5); and a new search after such a Clear showed its hits under the fold (3 of 3). Rewritten after, on REDcode's `openRows.ts`: `src/foldRule.ts` keeps how the modder left each row outside any search or filter, and what they did by hand since one came on, with a unit test for each case; `npm run smoke` passed on 5302040. Not yet seen on screen.

**EDGEweb's run on 5302040**, the same day: every case of the rule as expected (folds under one filter, a new filter and its Clear, rows nobody touched, with and without a search, a new search; the header's word, the line, the funnel, one Clear; the Library's and the Desk's folds). Found beside it, 3 of 3: a filter that leaves many starts its kinds folded, and when its words then leave few, the kinds already in the view stayed folded over their hits (`medium`, 79, to `medium badlands`, 1). The row's id did not change with whether the words leave few, so VS Code kept its own state. Fixed after: it does; `npm run smoke` checks `medium` to `medium badlands` (Fire opens over the match), passed.

**Passed, on screen, EDGEweb's run on 7dcf6df**, the same day, in the REDnode HUD theme, the pictures compared with its report: broad to narrow (`medium` 79 to `medium badlands` 1, 3 of 3; `trail` 222 to `badlands` 8, all six kinds open, 2 of 2); narrow to broad (all nine kinds fold, and after the Clear the kind opened by hand before the filter is open again, the rest folded, 2 of 2); folded by hand while narrow or broad holds through few, many and the Clear (2 of 2 each); with the search `fire` on, every kind with a match opens and the Clear goes back to the search's own folds (2 of 2); Fire folded under one filter, opened by a new one, folded again at its Clear (once). Meant so: going from few matches to many folds the kinds the narrow filter had opened by itself, since nobody opened them; one opened by hand stays open.

**The filled magnifier passed by EDGEweb's run, 2026-12-28, on 589e164** in EDGEkit (the owner's rule of that day): Search... on Effects is filled while a search is on and an outline after Clear the Search. Seen beside it: a tooltip can cover the line above the rows.

| | Do | Should see |
|---|---|---|
| 1 | Point at the Effects view | Its title has the magnifier, **Search...**, and the funnel, **Filter...** |
| 2 | **Search...** `lib fire medium` | 4 effects; the line above the rows says `Search "lib fire medium": 4 found` and the header `search`; one Clear button shows (the clear-all icon): **Clear the Search** |
| 3 | **Filter...** `badlands` | Only `lib_fire_medium_badlands`, still under Fire; the line adds `Filter "badlands": 1 of 4` and the header says `search · filter`; the funnel is filled; still one Clear button, the same icon, now **Clear the Filter** (in the Command Palette too, as **EDGEfx: Clear the Filter**) |
| 4 | Press that Clear | The filter goes and the search's 4 are back; the funnel is empty again, and the Clear button is **Clear the Search** again. (**EDGEfx: Clear the Search** in the Command Palette clears the search alone, the filter staying) |
| 5 | **Filter...** `nothing has this` | One line: no effect has those words in its name or path, and Clear the Filter shows them all |
| 6 | Press Clear twice on Effects; then on the Desk, **Filter...** a word of one of its effects | The whole list again; on the Desk only that effect, inside its folder, which is open, and the Desk's Clear has the same icon |

## Connect an Assistant, a row for each assistant found

**Build:** EDGEfx 0.1.1. The owner's yes of 2026-12-26 for every EDGE tool, with EDGEfx as the pattern (EDGEweb's question n1220-q10): a **Connect ...** row for each assistant found on the PC, then the rows for any client; and EDGEchat's point, that a plugin already carrying the server is said and nothing is added beside it. Claude Code and Codex, each through its own command (`src/connect.ts`). Then, at the owner's yes of the same day: Claude Desktop, Gemini CLI, Cursor, Windsurf and OpenCode, by an entry written into their own settings file after a backup, every other entry kept; a file that is not plain JSON is left as it is, with the entry to copy. Unit tests write a scratch home's files for all five.

**By script, 2026-12-26:** unit tests with a scratch home folder and stand-in commands: what is found, connected for every session, in this folder only, or through a plugin (installed, enabled and carrying `edgefx`), what each connect runs and in what order, and each refusal (a plugin has it, a `%VARIABLE%` path, no command, an add that failed after a remove). `npm run smoke` opens the list with a scratch home (Claude Code with the plugin carrying `edgefx`, Codex without) and reads its five rows; it never picks a **Connect** row. Steps 2 and 4 write the owner's real settings, so they are the owner's.

**Before:** the F5 window. On this PC Claude Code already has EDGEfx for every session, and Codex is installed without it.

| | Do | Should see |
|---|---|---|
| 1 | **...** menu of Effects, **Connect an Assistant (MCP)...** | A **Connect** row for Claude Code (connected), Codex, Claude Desktop, Gemini CLI, Cursor, Windsurf and OpenCode; a copy row for each; then **Copy a JSON entry** and **Reveal the server file** |
| 2 | **Connect Codex** | "EDGEfx is connected to Codex." In a terminal, `codex mcp list` lists `edgefx` |
| 3 | Open the list again | **Connect Codex** says connected |
| 4 | **Connect Claude Code** | "EDGEfx is connected to Claude Code." EDGEfx's output names the earlier registration it removed first |
| 5 | Start a new Codex session in your project's folder and ask "Find blue sparks in the game's effects" | **Look:** does it list effects from EDGEfx's tools? |
| 6 | Quit Claude Desktop from its icon by the clock. Then **Connect Claude Desktop**, start Claude Desktop, and ask it "Find blue sparks in the game's effects". Quit it again, and open the list once more | It says where the entry went and names the copy it kept. **Look:** does Claude Desktop list effects from EDGEfx's tools? After it quit, does **Connect Claude Desktop** still say connected? (Claude Desktop keeps its preferences in the same file; this says whether it writes the file back without EDGEfx's entry) |
| 7 | **Connect OpenCode**, then a new OpenCode session, with the same question | **Look:** does it list effects? Its `opencode.json` still has its other entries (pencil) |
| 8 | Any of Gemini CLI, Cursor or Windsurf you use: its **Connect** row, then the same question there | **Look:** does it list effects? |

**Skipped, not tried (2026-12-30):** steps 2, 3, 5, 7 and 8. The owner uses none of Codex, Gemini CLI, Cursor, Windsurf and OpenCode ("I Don't have Codex, we can skip", "I don't have any of those, we can skip", on REDcode's Current Tests page, relayed by EDGEweb). Only the unit tests' scratch homes cover them. What is asked of the owner is steps 4 and 6: Claude Code and Claude Desktop, two steps on the Current Tests page.

**Step 1 passed by EDGEweb's run** on 0.1.1, 2026-12-30, nothing pressed. Rows show for Codex, Gemini CLI, Cursor, Windsurf and OpenCode too, which the owner does not use, because their commands or folders are still on the PC, so the list is right.

**Steps 4 and 6 passed, the owner's run**, 2027-01-02, marked on the Current Tests page: Connect Claude Code; and Connect Claude Desktop, which lists effects from EDGEfx's tools and still says connected after it quit. **So Connect an Assistant is passed** for the assistants the owner uses: steps 1, 4 and 6. Steps 2, 3, 5, 7 and 8 were skipped, not tried.

## 3D effects, the probe

**The question:** can EDGEfx break a shape into pieces that carry a flat effect and fly apart ([design](design.md#3d-effects-pieces-that-carry-a-picture-draft-2026-12-29))? **Build:** the probe, 2026-12-29, `tools/build-shatter.mjs` in the probe's folder (never in a repo). It made four effects in the Desk folder **Shatter probe**, from the game's paper scrap (`lib_explosion_grenade_trash_01`, `paper-2`; drawn by the fire material at `Temperature 0`, so it does not glow): a 20-face sphere with a radius of 0.5 m, 1 m above the spot, each triangle a mesh of its own drawn by an emitter with one particle, with the game's medium gas fire sheet over its life. **By script:** each effect read back the same, and all 140 packed copies are the same as their readable side; 120 meshes packed with no warnings. **Waits on:** EDGEdeck's next deploy of `edgefx-shatter-probe-meshes`, which holds the meshes, since Try in Game carries only pictures.

**Before:** the meshes deployed, the game with a save, and the F5 window. Somewhere open, with ground in front of V.

| | Do | Should see |
|---|---|---|
| 1 | On the Desk, **Shatter probe**, **1 Sphere bursts, fire on each piece**: **Try in Game**, Where V looks | **Look:** a sphere of fire that holds for a moment, then bursts into spinning burning triangles? |
| 2 | **2 One fire across the sphere**, the same | **Look:** one fire across the whole sphere, which breaks with it? |
| 3 | **3 Pieces fall and land**, the same | **Look:** do the pieces fall and come to rest on the ground, not through it? |
| 4 | **4 Eighty pieces**, the same | **Look:** 80 smaller pieces, and does the game slow? |

**EDGEweb's run, 2026-12-30 at 14:25** (game 2.51, REDnode 0.106.3, EDGEfx 9739d52 in a trial editor, Play Live 4 m in front of V, Dogtown plaza): **step 1 crashed the game** as the effect began to play. The swap was clean (1 resource, 163 ms). Then an access violation reading `0xffffffffffffffff` at `Cyberpunk2077.exe+0xde7060`, on the worker thread `redDispatcher21`. Steps 2 to 4 were not run, since they are built the same way. **Not as expected.**

**What differs from the game's own, read offline:** two things are new at once.
- **The piece meshes.** Each mesh REDbridge's import writes has 9 vertex streams (slot mask 143), a layout hash of 0 and render masks of 0. EDGEfab's props and the Cyberspace meshes are the same, and they draw in the world. Both of the game's particle meshes looked at (`fx_curved_plane`, `fx_glass_piece_01`) have two streams more, `DestructionIndices` and `MultilayerPaint` (slot mask 159), a hash, and masks (4131, 4103). The mesh drawer may read those streams where a world mesh does not. Not known.
- **The modules.** Each piece has a set the paper never had: Position in place of SpawnSphere, and RotationRate3DOverLife, VelocityOverLife and Drag on. The counts are the paper's, and the packed copies are the same as their readable side. But a changed set has never been tried in the game.

**Next, one emitter each** (`tools/build-bisect.mjs`, the same Desk folder), played one at a time, **5 first**:

| | Do | Should see |
|---|---|---|
| 5 | **5 One piece, new modules, the game mesh**: **Play Live** | No crash: one burning paper rises 3 m, holds 0.4 s, then spins up. If it crashes, the modules are the cause |
| 6 | Only if 5 played: **6 The game paper, a piece mesh** | No crash: the game's 12 burning papers, each drawn as a triangle. If it crashes, the meshes are the cause |

**EDGEweb's run, 2026-12-30 at 18:19** (City Center plaza, Play Live in front of V, EDGEfx 9739d52): **neither crashed, and neither drew anything.** Step 5 played three times, at 8, 2 and 4 m, with nothing in 10 pictures. Step 6 played twice at 4 m, with nothing in 4 pictures. In the same spot, "2 Fire with its roar" showed plainly, and the app's log has a clean swap each time. **Not as expected.** Read afterwards: the game's `paper-2` is a paper scrap with `Temperature 0`, which does not glow, and its curved plane is 9.3 mm across. So step 5's piece, at size 1, was 9 mm wide and says nothing. Step 6, the paper at its own size on a 0.42 m piece, should have been 4 to 10 m across. That it drew nothing points at the piece meshes. Not proved.

**The second round** (`tools/build-bisect2.mjs`, the same Desk folder), one at a time:

| | Do | Should see |
|---|---|---|
| 7 | **7 The game paper, copied as it is**: **Play Live** | **Look:** a burst of 12 small paper scraps, as the game's grenade throws? If not, the copy itself does not draw, and 5 and 6 say nothing |
| 8 | **8 One piece, new modules, the game mesh, 0.5 m, glowing**: **Play Live** | **Look:** one burning plane, half a metre, rises 3 m, holds, then spins? If so, the new modules draw |
| 9 | **9 The game paper, a piece mesh, small**: **Play Live** | **Look:** 12 small triangles, 0.1 to 0.3 m? If not while 7 draws, a piece mesh does not draw, and REDbridge's import is asked for a particle mesh's streams |

**EDGEweb's run, 2026-12-30 at 18:26** (City Center plaza, in sun, 4 m in front of V), no crash:
- **Step 7 passed by EDGEweb's run:** 7 or 8 small dark scraps, gone after about 2.8 s.
- **Step 8:** one glowing piece of about half a metre, turning: **the new modules draw** on the game's mesh. **Unsure:** the piece stayed at chest height in every picture, and the 3 m rise and the hold were not seen. The pictures were 0.4 s apart. The drag of 1.2 should still have left a rise of about 2 m. Not known why.
- **Step 9 not as expected:** nothing drawn in seven pictures from 0.3 s to 4 s.

**So a mesh made by REDbridge's import is not drawn by a particle emitter**, and with the new modules in 20 emitters it crashed the game. Asked of REDbridge as [REDbridge #36](https://github.com/Edgemodders/REDbridge/issues/36): an import over a particle mesh that keeps the template's vertex layout (its two streams more, its hash and its render masks). Effects 1 to 4 and 6 wait on it, with meshes made again.

**The same evening, with REDbridge #36 built** (719e366, `layout: "template"`; EDGEweb's runs, 2026-12-30, 20:19 to 20:27, REDnode 0.107.0). Each test is the game's paper as it is, with only its mesh changed. Each was packed as `fx_pack` packs (`edgefx_try.archive`) and played through `edgefx__swap` and `edgefx__play` (`tools/build-template.mjs`, `build-half.mjs`, `build-half2.mjs`):

| | Mesh | In the game |
|---|---|---|
| 10 | Step 9's piece again, imported with the template's layout (checked: 11 streams, slot mask 159, its hash and masks) | Nothing drawn |
| 12 | The game's curved plane, byte for byte, at a new path in our archive | Draws |
| 13 | The curved plane exported to GLB by REDbridge and imported back with the template's layout | Draws |
| 14 | Our triangle, shrunk to the plane's 9 mm | Nothing drawn |
| 15 | 14 with a white vertex colour | **Draws**: sharp-cornered dark scraps |
| 16 | 14 with a white vertex colour, a second UV set and the node name `submesh_00_LOD_1`, as the plane's GLB has | Draws, as 15 |

**The cause: the probe's GLBs had no vertex colour** (`COLOR_0`). The import then writes the colour stream as zeros, so alpha 0, and the particle material draws the piece fully transparent. Read offline: the stream is `00000000` for each corner in 14 and `ffffffff` in 15. EDGEfx's own GLBs, when it makes pieces, must carry a white vertex colour. Whether #36's layout is needed as well is step 18. The burst again, with coloured pieces, is step 17, the last of the session.

**Steps 18, 19 and 17, the same night** (`build-half3.mjs`, `build-burst3.mjs`):
- **Step 18:** the white triangle **without** `layout: "template"` draws, as 15 did. So #36's layout is not needed for a piece to draw.
- **Step 19:** one burst piece (the new modules, real fire settings, a coloured sphere piece of 0.42 m) **draws**: one burning piece, bright yellow-white with ragged fire edges, turning, about 2.6 m up. That is its start of 1.4 m plus the play's 1.2 m. It did not rise. `VelocityOverLife` with modulate multiplies the speed as it goes, so the 0.4 s hold at 0 most likely wiped the 3 m/s out. Not proved; it fits 8 and 19. Step 17 was built again without the hold (`shatter-c2`).
- **Step 17 crashed the game again** (2026-12-30 at 23:54, one play, about a second after it). **Not as expected.** REDnode's fault log has the same fault as step 1's crash: reading `0xffffffffffffffff` at `Cyberpunk2077.exe+0xde7060`, on a `redDispatcher` worker, with the same 16 frames. So it is one cause, and not the meshes' colour or layout.

**What is left to tell apart** (`tools/emitter-diff.mjs`): the burst's first emitter and step 19's piece differ only in values (place, speed, spin, mesh path, the fire's settings). The particle systems around them differ only in the emitter count, 20 against 1. Every effect of one emitter played safely; both effects of 20 crashed. So the next runs ask how many emitters, or how many different meshes. Each may crash the game, so each is run only at the end of a game session, with the owner's word (`tools/build-count.mjs`, `Projects\EDGEfx_Probe\shatter-count`):

| | Archive | Asks |
|---|---|---|
| 20 | `20same`: the 20 emitters all drawing one mesh | If it plays, many different meshes are the cause; if it crashes, many emitters are |
| 21 | `2`, then `5`, then `10`: the first pieces, each its own mesh | From how many it crashes |

**The owner's yes, 2026-12-31** (in EDGEweb's chat): EDGEweb may run steps 20 and 21 at the very end of a test session. Read the same day across all the game's particle systems (`per-system.mjs` in the scratch scan): **none has more than 15 emitters**, and the 69-emitter hologram spreads its emitters over several systems. Both bursts that crashed had 20 in one. Two more archives, for the same runs:

| | Archive | Asks |
|---|---|---|
| 21 | `shatter-count15\15`: the first 15 pieces | As many as the game's own fullest system |
| 22 | `shatter-split`: the 20 pieces in **two particle systems of 10**, both at 0 (`tools/build-split.mjs`) | If it plays where 20 in one crashed, the limit is emitters to a system, and EDGEfx splits |

**Order**, safest first, one play each, stopping at the first crash: 2, 5, 10, 15, then the split 20 (step 22), then 20 on one mesh (step 20) last, which is expected to crash if the limit is emitters to a system. Step 22 has the owner's own yes, given in EDGEfx's chat on 2026-12-31.

**EDGEweb's run, 2026-12-31, 13:16 to 13:18** (REDnode 0.107.1, app 0.2.3, Little China in daylight, one play each, in that order):
- **Step 21 passed by EDGEweb's run:** 2, 5, 10 and 15 emitters in one particle system, each its own mesh. The game held each time, and the pieces drew.
- **Step 22, the crash half, passed by EDGEweb's run:** the 20 pieces in two particle systems of 10. The game held. All 20 drew as one sphere and burst, far apart about 1.5 s after the play.
- **Step 20 crashed, as expected:** 20 emitters on one mesh, about 1 s after the play. Same fault as steps 1 and 17 (`+0xde7060`, the same 16 frames).

**So the crash is emitters to one particle system:** 15 is safe, 20 crashes, and 16 to 19 were not tried. Many different meshes are not the cause. EDGEfx puts at most 15 pieces in a particle system, as the game's own effects do.

**Step 22, the look, not as expected:** the pieces showed as dark, translucent, smoky scraps, not burning ones (the pictures looked at). They kept the game paper's fire settings (`Temperature 0`, which does not glow), where step 19's single piece had `lib_fire_medium`'s `fire_3` settings and burned bright. That was the build's doing, not the game's. The pictures were stills from 0.1 s to 3 s, so the spin and the shrinking were not seen.

| | Archive | Should see |
|---|---|---|
| 23 | `shatter-split-fire` (`tools/build-split-fire.mjs`): step 22 with `fire_3`'s settings (`Temperature 35`) and the fire sheet over each piece's life | **Look:** a sphere of bright fire, about 1 m, bursts into 20 burning triangles that fly out, turn, and shrink away by about 4 s? Two systems of 10, the structure that held in step 22 |

**Step 23 passed by EDGEweb's run**, 2026-12-31 at 14:18 (game 2.51, REDnode 0.107.2, Little China), with the pictures looked at. A sphere of bright fire about 1 m wide, made of its triangles (their seams show), bursts. Its burning pieces fly out in every direction, turn and shrink: about a dozen in view at 2.5 s, small sparks at 3.8 s, none at 4.9 s. It played twice, about three bursts in all, each let run to its end. No crash, and no fault log. EDGEweb's remark: with the fire sheet, a piece in flight reads as a tongue of flame, not as a triangle with straight edges.

**So the probe answers the owner's idea:** a shape broken into pieces that each carry a flat effect, burst by a push worked out in EDGEfx, plays in the game. It needs a white vertex colour in each piece's GLB, and at most 15 emitters to a particle system. Not run: the fall and land (effect 3) and 80 pieces (effect 4), which need building again on these terms.

## Shatter

**The question:** does **Shatter**, the first slice of 3D effects (agreed by the owner on 2026-12-31), make shapes that play in the game as the probe's did, in each motion, and do their piece meshes go along? **Build:** EDGEfx main at 5c8254b and later ([Shatter a shape](shatter.md)).

**By script, 2026-12-31:**
- Unit tests (160): the shapes and their pieces, a GLB read back in the game's axes, a node's place, the motions, six and five modules a piece, at most 15 pieces to a system, and the meshes carried and removed with an effect.
- The core against the probe's step 23, which played (`check-shatter-core.mjs` in the probe's folder): the same modules, material and masks.
- End to end through the released REDbridge on a scratch Desk (`check-shatter-desk.mjs`): a 20-piece sphere in 10 s, 15+5 emitters, packed copies the same, and Try in Game's archive with all 20 piece meshes.
- `npm run smoke:mcp`: `fx_shatter` makes a falling cube of 12, and `fx_pack` carries its 12 meshes.
- The test GLBs (`make-test-glbs.mjs`): `diamond-8.glb` is read as 8 pieces standing upright; `sphere-320.glb` is refused in words.

**Before:** an editor with EDGEfx at 5c8254b or later, and the game with a save and EDGEfx's app. Somewhere open, with ground in front of V. The test GLBs are in `E:\Modding\Cyberpunk 2077\Projects\EDGEfx_Probe\shatter-glbs`.

| | Do | Should see |
|---|---|---|
| 1 | In **Create**, open **Start from** | A **Shatter** group: **Sphere, 20 pieces**, **Sphere, 80 pieces**, **Cube, 12 pieces**, **Plane, 32 pieces**, **A 3D file (GLB)...**. Picking one shows **Motion**, **Strength**, **Metres across** and **Seconds** in place of the plain starts' fields |
| 2 | **Sphere, 20 pieces**, **Burst**, the rest as they are, **Create** | A note counts the pieces, then "Sphere burst is on the Desk, in 20 pieces". Its page opens: 20 parts, `piece_01` to `piece_20` |
| 3 | **Play Live**, in front of V | **Look:** a sphere of fire about 1 m wide bursts into burning pieces that fly out, turn and burn away in about 4 s? |
| 4 | **Cube, 12 pieces**, **Fall**, **Create**, then **Play Live** | **Look:** do the burning pieces drop and come to rest on the ground, not through it? (Collision is not tried in the game yet) |
| 5 | **Plane, 32 pieces**, **Drift**, **Colour** blue, **Create**, then **Play Live** | **Look:** blue fire pieces spinning off slowly? |
| 6 | **Sphere, 80 pieces**, **Burst**, **Create**, then **Play Live** | **Look:** 80 smaller burning pieces burst. Does the game keep its pace? (Six particle systems of up to 15) |
| 7 | **A 3D file (GLB)...**, **Create**, pick `sphere-320.glb` | Refused in words: 320 triangles, up to 90 |
| 8 | The same with `diamond-8.glb`, **Burst**, then **Play Live** | **Look:** a standing diamond of fire, taller than wide, bursts into 8 pieces? |
| 9 | **Add to Project** on Sphere burst | In the project, `sphere_burst.effect` and `sphere_burst_piece01.mesh` to `piece20.mesh` beside it, renamed for the project's path |
| 10 | Ask an assistant with EDGEfx's server for a falling cube (`fx_shatter`), then play it | It asks first; a cube of 12 pieces on the Desk, which plays as in step 4 |

**EDGEweb's run, 2026-12-31, 19:45 to 20:01** (893620f in EDGEkit, app 0.2.3, REDnode 0.107.4, Play Live 8 m ahead, City Center plaza), no crash at any point. **Steps 1 to 9 passed by EDGEweb's run**, with the frames looked at:
- The editor steps (1, 2, 7 and 9) as written. The 20-piece sphere was made in 0.9 s. The 320-triangle GLB was refused with its reason. In a project: `sphere_burst.effect` and its 20 meshes, renamed.
- **Step 3:** a ball of burning pieces bursts; they turn, fly out and burn away in about 4 s.
- **Step 4:** the pieces drop and stop on the ground, and none goes through it. But they kept turning in place there. Mended in the next commit: a fall's spin fades by 30% of its life. Step 4 again is asked of the next run.
- **Step 5:** the blue pieces spin off slowly. But the plane stood edge-on to V, so from the front it read as a thin line. EDGEfx's app turns the empty entity it plays an effect on to face V's way. Whether the effect turns with it is not known; a second play, with V facing another way, tells.
- **Step 6:** 80 pieces in six particle systems burst, at 31 to 32.8 frames a second against 31.7 with nothing playing: no cost seen.
- **Step 8:** the diamond bursts into its 8 burning pieces.

**Step 10 was not run:** EDGEfx's tools ask at every call, and the owner was away. It can be run by script instead, as Parts' step 7 was: `fx_shatter` through the server, then `fx_pack`, `edgefx__swap` and `edgefx__play` in a test session. The "asks first" half is the server's mark, which `npm run smoke:mcp` checks.

**EDGEweb's run on 9654012, 2026-12-31, 20:08 to 20:12**, no crash. **All ten steps are passed by EDGEweb's run.**
- **Step 4 again:** the pieces tumble as they drop, turn a little after landing (to about 1.1 s), then lie still and burn out where they lie. None goes through the ground.
- **Step 10 by script** (the server built at 9654012, a scratch Desk): `fx_shatter` with a cube and Fall answered "Cube fall", 12 pieces. `fx_pack`, `edgefx__swap` and `edgefx__play` played the same falling cube as step 4. `fx_shatter` carries the ask-first mark; `fx_pack` does not.
- **The plane's facing:** played twice at one place, V facing west, then south. Facing west it is edge-on, a thin line; facing south its whole face shows, a grid of 32 blue pieces that opens into a wide arch. **So a played effect keeps its world direction and ignores V's facing.** Turning it to face V is for EDGEfx's app in the game, not for Shatter: not known yet how the game's `PlayEffectDeviceOperation` can be given a turn (later).

## Detail, the probe

**The question:** what does each of the other textures a part's material reads look like in the game, turned on or changed ([design](design.md#detail-what-each-material-reads-survey-2027-01-02))? Agreed by the owner on 2027-01-02. **Build:** the probe, `tools/build-detail.mjs` in the probe's folder (never in a repo): four copies in the Desk folder **Detail probe**. Only each material's own settings change; nothing packed changes. The noise is `fx_low_frequency_noise_01_d.xbm`, the game's own, which a glowing incense tip uses for distortion. **By script:** each read back with its new settings.

**Before:** the game with a save, EDGEfx's app, an editor with EDGEfx. Play the game's own effect first, then the copy, at the same spot.

| | Do | Should see |
|---|---|---|
| 1 | `lib_fire_medium` (the game's), then **1 Fire, a moving mask** (a soft noise mask on its six fire emitters, tiling 1, scrolling, 0.6 strong) | **Look:** does the copy's fire break up in soft patches that drift through it, where the game's is whole? |
| 2 | **2 Fire, the mask more** (tiling 2, three times as fast, fully strong, inverted) | **Look:** smaller patches, moving faster, more of the fire hidden, the other way round from 1? |
| 3 | `d_loot_drop_blue` (the game's), then **3 Glow, distortion on** (distortion turned on where it had none: the noise, amount 0.3, drifting) | **Look:** does the copy's blue glow wobble and warp, where the game's is a still round glow? If the same, turning distortion on needs more than its texture |
| 4 | `ktn_aberration_field` (the game's), then **4 Heat haze, three times** (strength 50 to 150) | **Look:** does the copy bend what is behind it much more? |

## The assistants' REDbridge, ended when not used

**The question:** does EDGEfx's MCP server end its own REDbridge at REDcode's **Stop REDbridge**, and after 15 minutes without a call, and start it again at the next call (EDGEfx #2)? **Build:** EDGEfx main at 49ae071 and later. **By script, 2027-01-01:** unit tests against a stand-in REDbridge (ended when idle and started again; busy while a call runs or ran in the last 5 seconds; the answer in REDcode's folder, once for each request, a new one only). `npm run smoke:mcp` passes.

**Before:** an assistant (Claude Code) with EDGEfx's server built at 49ae071, started outside REDnode so it runs a REDbridge of its own; REDcode with **Stop REDbridge**.

| | Do | Should see |
|---|---|---|
| 1 | Ask the assistant to describe an effect (`fx_describe`; `fx_find` answers from the saved list and starts no REDbridge), then wait 10 s | A REDbridge process started by EDGEfx's server |
| 2 | **REDcode: Stop REDbridge** | Among the answers, EDGEfx's: `tool` EDGEfx, `where` assistant, `result` freed. That REDbridge process is gone |
| 3 | Ask the assistant to describe another effect | It answers as before; a REDbridge runs again |
| 4 | Leave it 15 minutes without a call | The REDbridge process ends by itself |

**Steps 1 to 3 passed by EDGEweb's script**, 2027-01-01, on 49ae071's build:
1. A REDbridge ran under the server's Node.
2. Stop REDbridge got `{"tool":"EDGEfx","where":"assistant","result":"freed"}`, and the process was gone. Asked within 5 seconds of a call, it answered busy, rightly.
3. The next call answered in 6.2 s, with a new REDbridge.

**Step 4 passed by EDGEweb's run**, 2027-01-01. After one `fx_describe` at 08:55:45 and nothing since, the REDbridge (about 1.2 GB) stood under the server; at 09:10:55 the server ended it by itself and wrote "REDbridge was idle for 15 minutes and was ended to free its memory. The next call starts it again". The server stayed up. **So all four steps are passed.**

## Opened from another EDGE tool

**The question:** does a game effect shown in REDcode's **Game Assets**, or in EDGEdb, open in EDGEfx (EDGEfx #3)? EDGEfx declares in `package.json` that it opens `.effect` files (`edgemodders.opens`, REDcode #70), and `edgefx.openEffect` takes a plain game path. **Build:** EDGEfx main at the commit after a348645, and REDcode at 6efd63b or later (its **Open In...** reads the list). **By script, 2027-01-01:** a manifest test (the entry well formed, in REDcode's shape, naming a command EDGEfx has).

| | Do | Should see |
|---|---|---|
| 1 | In REDcode's **Game Assets**, right-click `base\fx\_library\fire\lib_fire_medium.effect` | **Open In...** lists **Open in EDGEfx**, then **Open in REDcode** |
| 2 | **Open in EDGEfx** | EDGEfx's page for **lib_fire_medium**, as when it is opened from the Effects view |
| 3 | In EDGEdb, open the same effect in its tool | The same page in EDGEfx |

**Passed by EDGEweb's script**, all three steps, 2027-01-01, on 7a0a167. The `.effect` listed **Open in EDGEfx**, then **Open in REDcode**. EDGEfx's `lib_fire_medium` page opened; the first time, after reading the game's 4,382 effects. EDGEdb's **Open in EDGEfx** opened the same page.

## Plays in a granted test session (the split of fx_play)

**Build:** EDGEfx main at 49e9289 and later (`fx_pack`), and EDGEfx's app 0.2.3 (its play, stop and swap as tools for assistants, swap only for `edgefx_try.archive`). The owner's yes of 2026-12-29 (EDGEweb's n1229-q1): playing, stopping and swapping work through REDnode while a test session the owner granted in the game runs; `fx_play` goes on asking. EDGEfx keeps playing through 0.2.2 (`APP_NEEDS`). **By script:** `npm run smoke:mcp` packs with `fx_pack` (no ask, nothing in the game); the app's unit tests refuse any archive but EDGEfx's own. **Deploy:** app 0.2.3 is in EDGEdeck's library as `edgefx-app-for-rednode` (2026-12-29), for its next deploy; the 0.2.2 in the game was put there by Install App.

**EDGEweb's run, 2026-12-29 at 23:04** (REDnode 0.106.3, app 0.2.3, a test session with all six boxes): step 1's first half as expected, `fx_pack` with no ask, from the Desk copy "lib_fire_medium blue". Its second half could not run: `test_call` answered that no REDnode tool `edgefx__swap` is offered now. REDnode's `docs/mcp.md` says mods' own tools are outside `test_call`, and each that is not read-only always asks. So steps 1 (second half), 2 and 3 are not run. **Waits on REDnode** letting a test session run mods' tools (EDGEweb told REDnode's session). Not a fault in EDGEfx.

**EDGEweb's run, 2026-12-30 at 19:52** (REDnode 0.107.0, which runs mods' tools in a test session; app 0.2.3; `fx_pack` from the server built at 92bc695): **steps 1 to 3 passed by EDGEweb's run.**
1. "lib_fire_medium blue" packed with no ask, `edgefx__swap` answered in 175 ms, and `edgefx__play` burned the blue fire 4 m ahead (the picture looked at).
2. `edgefx__stop` answered stopped, and the fire was gone 3 s later.
3. Another archive was refused in words ("swap takes only EDGEfx's own edgefx_try.archive, as fx_pack makes it").

Step 4 was not run, since the ask would wait on the owner's screen. It is REDnode's own rule (`docs/mcp.md`: a mod's tool that is not read-only always asks), not EDGEfx's, so this test is done.

**Before:** the game with REDnode, app 0.2.3 in it, a save, and a test session granted in the game with tools that may call mods. An assistant with REDnode's and EDGEfx's MCP servers.

| | Do | Should see |
|---|---|---|
| 1 | `fx_pack` a Desk copy, then REDnode's `edgefx__swap` with its archive and `edgefx__play` with its request | No ask at the desk; the copy plays in the game |
| 2 | `edgefx__stop` | It stops |
| 3 | `edgefx__swap` with any other archive | Refused in words |
| 4 | Outside a test session, `edgefx__play` | REDnode asks first |

## Sound in an effect, the probe

**Build:** the probe, 2026-12-27, for the owner's ask of the same day: an effect that plays an EDGEwave sound or a sound file of the modder's own, from where the effect plays. The game has it already: an effect's `events` can hold sound parts (`effectTrackItemSound`: a sound event's name, a start, `positionName`), as 911 of the game's 4,382 effects do. A looping sound is three events, as in `lib_gas_flames_01`: a start, the loop, and a stop just after the effect's loop ends. `tools/build-sound.mjs` in the probe's folder (never in a repo) put four effects in the Desk folder **Sound probe**: game effects with no sound of their own (`lib_sparks_impact_small_02`, `lib_fire_medium`) and sound parts added, read back whole. Effect 4's sound is the modder's own: a 1.6 s chirp (three rising beeps, then a falling sweep) made into the event `edgewave_edgefx_chirp` by EDGEwave's `sound_custom`, a REDmod custom sound of the kind `mod_sfx_low_occlusion`, in the probe's project `Projects\EDGEfx_Probe\EDGEfx Sound Probe`. REDmod reads custom sounds when the game starts, so test 2 needs a restart. **Not known:** whether an effect's sound plays from its place, whether a looping one stops with the effect, and whether a custom sound plays from an effect at all.

**By script, 2026-12-28, EDGEweb's run** on a74091b, on a copy of the folder: the four effects' pages say what was built: 1 and 4 with 8 emitters, a light and one sound (`w_expl_small`, `edgewave_edgefx_chirp`), 2 with 7 emitters, a light and three sounds (start, loop, stop), 3 with two. What they sound like in the game is the owner's.

**EDGEweb's run in the game, 2026-12-29** (7dcf6df, REDnode 0.106.1), reading the sound events the game posted: 1 posted `w_expl_small` once, with the sparks; 2 posted `amb_g_fx_fire_flames_stream_start_loop` at play, both times, but **Stop never posted `amb_g_fx_fire_flames_stream_stop_loop`** (two tries): the page said "Stopped." and the fire went; 3 posted `amb_g_fx_fire_flames_stream_loop` and no stop event, as built. So a sound part works as a start. Why the stop is not posted, read from EDGEfx's app (not tried): its Stop ends the effect with `Kill()` and removes the entity that owns it, so the timeline never reaches the stop event just after the loop. The game's `gameFxInstance` also has `BreakLoop()`, which lets an effect run out of its loop and on to the end of its timeline: a stop for Add Sound to use, in a new version of the app (the owner's deploy). Whether the roar ends anyway, with its emitter, cannot be told from outside: the owner's ears. All four steps marked unsure on the page.

**Before:** the F5 window with the Desk folder **Sound probe**; the game with EDGEfx's app and a save, V outside with room to walk.

**Test 1, the game's own sounds (no restart):**

| | Do | Should see |
|---|---|---|
| 1 | **1 Sparks with a bang**: turn on **Where V looks**, look at a spot about 15 m away, **Play Live** | **Look:** is the bang heard from where the sparks are, not inside V's head? |
| 2 | **2 Fire with its roar**, **Play Live** where V looks, about 10 m away; walk up to it, past it, and away, turning around | **Look:** is the roar louder near it, quieter away, and from its side when V turns? |
| 3 | **Stop** | **Look:** does the roar stop with the fire? |
| 4 | **3 Fire, its roar without the stop**, **Play Live**, then **Stop** | **Look:** does the roar stop too, or go on? |

**Test 2, your own sound:** the chirp went into the game through EDGEdeck instead of Pack and Install. The probe's folder `sound-mod` holds the REDmod (`mods\edgefx_sound_probe`, its `info.json` and the wav), in EDGEdeck as `edgefx-sound-probe-chirp`. EDGEweb deployed it with the owner's yes on 2026-12-30 at 03:42, and REDmod prepared it.

**EDGEweb's run, 2026-12-30:** step 5 **passed by EDGEweb's run**. Step 6, the game's side: "4 Sparks with your own chirp" played at 4 m in front of V and at 11.8 m where V looks. Both times the sound trace showed one event as the effect began. It shows as `mod_sfx_low_occlusion`, the type `info.json` gives the chirp: REDmod posts the slot's name, not the sound's, so a trace that looks for "edgefx" finds nothing. Where the chirp is heard from (step 6) and whether it is quieter far away (step 7) are the owner's.

| | Do | Should see |
|---|---|---|
| 5 | Start the game with REDmod's mods on (**Run Game**); load a save | The game starts |
| 6 | **4 Sparks with your own chirp**, **Play Live** where V looks, about 10 m away | **Look:** is the chirp heard, from where the sparks are? |
| 7 | Walk about 30 m away and **Play Live** again at the same spot | **Look:** is it quieter with distance? |

## Play Live, lit in any theme

**Build:** EDGEfx 0.1.1. In the REDnode HUD theme the main buttons are already yellow, so a lit **Play Live** (a thin yellow ring) looked like an unlit one: seen in the docs' pictures on 2026-12-20. Now its ring is set off by a gap of the page's own colour (`media/buttons.css`). Agreed by the owner on 2026-12-20.

**Before:** the F5 window with EDGEfx 0.1.1 in the REDnode HUD theme, and the game with EDGEfx's app.

| | Do | Should see |
|---|---|---|
| 1 | Open any effect's page and press **Play Live** | **Look:** while it plays, is there a yellow ring around **Play Live**, with a dark gap between it and the button? |
| 2 | Point at **Play Live** while it plays | The ring stays |
| 3 | Press **Stop** | The ring goes |
| 4 | Press **Play This** on one emitter | Its button has a yellow border and text while it plays, as before |

**Passed by EDGEweb's run** in the game on 589e164, 2026-12-28: all four steps (with test 2 of Parts, on the page).

## Adding parts

**The question:** does the game play parts EDGEfx adds to an effect, and does an effect still play with parts taken away? EDGEfx has only changed parts so far. Agreed by the owner on 2026-12-19, a test before any buttons. It is not part of the first release.

**What the game does:** of 244 of its effects, 56 have more than one particle system on the timeline, 38 of them each with a file of its own, and in 29 they start at different times.

**Build:** five effects in the owner's Desk folder **Added parts**, by `tools/build-parts.mjs` in the probe's folder. By script, 2026-12-19: each reads back as made, and every packed copy agrees.

**The owner's run, 2026-12-20:** "Sitting 11 all worked".

| It shows | |
|---|---|
| A part can be added inside an effect's particle system, or as a system of its own on the timeline | Both play. The second has its own start, and is how the game's own layered effects are most often made |
| A part on the timeline can start later than the rest | The smoke, 1 s after the burst |
| A light can be added | In the colour given to it |
| Parts can be taken away | The fire with two of its seven left |

| | Do | Should see |
|---|---|---|
| 1 | On the Desk, open **Added parts**, then **1 Burst alone**, and press **Play Live** | The purple burst by itself, to compare with |
| 2 | **2 Sparks in the same system** | **Look:** are there sparks with the burst? |
| 3 | **3 Sparks on the timeline** | **Look:** are there sparks with the burst? |
| 4 | **4 The whole spell** | **Look:** a burst with sparks and a purple light, then a puff of white smoke a second later? |
| 5 | **5 Fire with five parts removed** | **Look:** does a thinner fire than the game's medium one burn? |

## The game's own, replaced: muzzle flashes

**The question:** does the game play an effect that EDGEfx put in place of its own? The Blackwall test asked it and needs a gun or a save the owner does not have. Pistols' muzzle flashes ask the same, in any save.

**By script, 2026-12-19:** of the 52 effects found by `w pistol muzzle`, 44 take green, the Unity's and the Lexington's among them. The other 8 have no colour to change.

**Before:** the F5 window, a REDcode project for a test mod, and V with any pistol.

| | Do | Should see |
|---|---|---|
| 1 | In Effects, find `w pistol muzzle` and press the palette on top of the view | A page with 52 effects |
| 2 | Pick green, press **Recolour**, and choose the project, **in place of the game's own** | Each row says what was changed. The Project view has 44 |
| 3 | Pack and install the project with REDcode, and load a save | The mod is on |
| 4 | Draw a pistol and fire it, somewhere dark if you can | **Look:** is the flash green? |
| 5 | Take the mod out again | |

## With the real REDcode, in a clean VS Code

**By script, 2026-12-19:** `edgefx-0.0.30.vsix` beside REDcode 0.10.19, the store's build, in a VS Code 1.151.0 with a new profile, on game 2.51: 13 of 13. Both start; the game's effects are read; Create knows REDcode's keys, makes a blue fire, and its page opens; Change makes it twice as big; Find, a page, Clone; REDcode opens a project and Add to Project puts the effect in it; after a reload the tabs are back. Not pressed: Generate, which costs money, and Install App, which writes to the game. REDcode and REDbridge (0.23.0) were copies of those on the PC, so fetching them the first time is not covered.

## Install App

**The question:** can a new user go from nothing to an effect in the game with no Developer mode and no pasted path? Agreed by the owner on 2026-12-19, for the first release. The app is 0.2.2: it starts by itself once it is installed.

**By script, 2026-12-19:** a unit test (it stops without REDnode, updates its own, and leaves a mod manager's files and another package's alone), and `npm run smoke`, 90 of 90, with a REDnode folder of its own. On the dev PC with the game running, REDnode saw the installed app within a second and kept the development copy running; it was taken out again, so the test starts from nothing.

**Before:** the game running with a save loaded. REDnode's Settings panel (**F10**, the **REDNODE** tab, the gear): take EDGEfx's folder out of **Development folders** with its **Remove** button, since that copy would run in place of the installed one.

| | Do | Should see |
|---|---|---|
| 1 | In the F5 window, open one of the game's effects and press **Play Live** | "EDGEfx's small app for REDnode is not running in the game", with **Install App** |
| 2 | Press **Install App**, then **Install App** in the question | "EDGEfx's app is in the game" |
| 3 | Press **Play Live** again, and **Allow** in the game if it asks | **Look:** does the effect play, with nothing to switch on first? |
| 4 | Play a copy from the Desk | It plays, or says that EDGEfx may not swap archives yet: allow it in the Mod Manager, and it plays |

## Game Tab

**Asked for by the owner on 2026-12-20:** seeing an effect without alt+tab. The tab is REDcode's, which passed the owner's tests in November and is in no released REDcode yet: asked for in [REDcode #58](https://github.com/Edgemodders/REDcode/issues/58). EDGEfx 0.0.32 has the button, shown only when REDcode says it can.

**By script, 2026-12-20, on 0.0.33:** `npm run smoke`, 97 of 97, with a stand-in: no button with a REDcode that has no tab; it comes by itself once REDcode says it can, and opens the tab once, beside the page. With REDcode's main (d46665d) and REDbridge 0.24.0 in a clean VS Code, the button and its icon show. The tab itself was not opened: the game was running, and it would have docked it.

**Before:** the folder `E:\Modding\Cyberpunk 2077\REDcode` open in VS Code, **Run REDcode and EDGEfx** picked in Run and Debug, and F5. The game closed. After REDcode's own test of the tab (its RC50), in the same window; if RC50 closed it (GT-9), press F5 again.

| | Do | Should see |
|---|---|---|
| 1 | Open an effect's page and press **Game Tab** | The game starts in a tab beside the page |
| 2 | Load a save, go back to VS Code with the release key the tab names, and press **Play Live** | **Look:** does the effect play in the tab, with its page still in view? |
| 3 | Change the effect's colour, then **Save and Play** | **Look:** does the new colour show, without leaving VS Code? |

## The report, and Fix

**From the owner's run of 2026-12-20:** "I don't think a modder would fully understand the current language for what disagrees, why and how to fix it (if it can be)." The report spoke of a readable side and a packed copy, did not say why they differ, and offered nothing. Since 0.0.31 it says what the editor shows and what the game plays, side by side, why, and what to do, and **Fix** writes the one into the other.

**By script, 2026-12-20:** 111 unit tests; `tools/probes/fix-check.mjs` over all 10,011 files: of 372 emitters that differ 283 are fixed, 89 left with the reason, none wrong; both smoke tests find, read and fix a copy of `q113_fake_shoots`.

**Before:** the F5 window with EDGEfx 0.0.31. The game is not needed.

| | Do | Should see |
|---|---|---|
| 1 | In Effects, find `q113 fake shoots`, right-click `q113_fake_shoots`, **Check the Packed Copy** | "The game does not play what the editor shows, for 1 of 2 emitters", and Life time with both values |
| 2 | Read it through | **Look:** would a modder now understand what differs, why, and what to do? |
| 3 | Clone it to the Desk as **Shoots**, and check the copy | The same, with a **Fix** button |
| 4 | Press **Fix** | "The game plays what the editor shows, for all 2 emitters" |

## Before the first release: three small ones

Found on 2026-12-19, going through what no hand has tried: **Faster or slower** was never played in the game, `fx_picture` was never asked for by a person, and nobody has read a check's report through.

| | Do | Should see |
|---|---|---|
| 1 | Clone `lib_sparks_impact_small_02` to the Desk as **Fast Sparks**, and press **Play Live** | The sparks, as the game's own |
| 2 | **Change...**, **Faster or slower**, `3`, **Every emitter**, then **Play Live** | **Look:** do the sparks fly out faster and further? |
| 3 | Ask Claude Code: "Give Fast Sparks' first emitter the flame picture I made before, and play it." | It finds the picture, asks you first, and draws no new one. **Look:** has the effect changed? |
| 4 | In Effects, find `q113 fake shoots`, right-click `q113_fake_shoots`, **Check the Packed Copy**, and read the report | "1 of 2 emitters disagree". **Look:** would a modder understand what disagrees and why it matters? |

## Create, and From Words

**Build:** EDGEfx 0.0.26. [Create a new effect](create.md) says what it does. Asked for by the owner on 2026-12-19: a Create view as EDGEanim has it, with a template to start from beside the description.

**How a plain effect is made:** from one small effect of the game's, the one the picture sheets test and the trial played, with its settings replaced. New since those: the loop (a loop entry, a marker on the timeline, and an emitter that runs on, as 68 of the game's looping effects were seen to have it), many at once, and rising. All three were seen in the game on 2026-12-19.

**By script, 2026-12-19:**

- 108 unit tests.
- `tools/probes/create-check.mjs`: the four plain effects read back the same, their packed copies agree, and their pages say what was asked. The ten of the game's are there and take a colour.
- `npm run smoke`: 87 of 87. A description fills in the form, Generate puts the effect with its picture on the Desk, two quick presses draw once, a fire is started without words, and From Words on its Picture page draws one, takes it and saves it. The image service is a stand-in: no picture was paid for.

**The owner's run, 2026-12-19, on 0.0.29:** "Sitting 9 and 10 both worked". The files and logs agree: the real service drew three sheets, two from these buttons and one for the assistant, and the purple burst, the rising smoke, the many, and the fire with its new flames were each played.

**Before:** the F5 window with EDGEfx 0.0.26, and the game with EDGEfx's app. Steps 2 and 6 each cost you about $0.11 at OpenAI.

| | Do | Should see |
|---|---|---|
| 1 | Open EDGEfx's side bar | **Create** on top. If it is short, drag its lower edge down |
| 2 | Type `a burst of purple magic with curling sparks`. Press **Generate**: its tooltip says about $0.11. The first time, REDcode asks whether EDGEfx may use your key: **Allow** | **Start from** turns to One burst and **Colour** to Purple as you type. After about a minute the effect's page opens, with its picture |
| 3 | **Play Live** | **Look:** does it look like what you described, in purple? |
| 4 | In Create, empty the description. Pick **Rising, again and again** and **Green**, press **Create**, then **Play Live** | **Look:** does green smoke keep rising, one puff after another, with no gaps? |
| 5 | The same with **Many at once, scattered** | **Look:** are there many small puffs around one spot? |
| 6 | Pick **Fire, small**, press **Create**. On its first part press **Picture...**, then **From Words...**, describe a flame, and press **Generate** | After about a minute your picture plays on top, and is under **Made from your words** |
| 7 | **Save and Play** | **Look:** does the fire still look like a fire, with your flames in it? |

## A sheet from words, the trial

**The question:** do the frames of a sheet made from words read as one motion? Agreed by the owner on 2026-12-19, with at most US$2 to spend on their own keys.

**Two subjects:** a puff of grey smoke, and a burst of magic. Each sheet was measured: how much a frame differs from the one before it (0 is the same, 1 nothing in common), its worst jump, and how far the middle of the picture moves between frames.

| Way | Frames | Smoke: change, worst, middle | Burst: change, worst, middle | Price of one sheet |
|---|---|---|---|---|
| The whole grid in one picture, OpenAI `gpt-image-2.6-sunburst` | 64 | 0.08, 0.22, 1.0% | 0.10, 0.20, 0.9% | US$0.11, about 50 s |
| The same | 16 | 0.22, 0.56, 1.8% | 0.28, 0.48, 1.5% | US$0.05 |
| The same, Google `gemini-3-pro-image` | 16 | 0.23, 0.54, 4.3% | 0.38, 0.58, 8.6% | US$0.18 |
| One picture, grown, turned, bent and broken up by a script | 64 | 0.09, 0.23, 1.2% | 0.19, 0.36, 1.3% | US$0.04 |
| The game's own `fx_smoke_puff_8x8`, to compare | 64 | 0.12, 0.27, 1.7% | | |

- **The whole grid of 64 in one picture is the way.** By these measures it is as steady as the game's own smoke, and by eye the same puff grows and thins out from frame to frame.
- OpenAI's grids of 16 have thin grey lines between the cells, and shapes that change between frames. The grids of 64 show neither.
- The smoke reaches the edge of its cell in the middle rows, though the words ask it not to. Each cell is faded out towards its edge afterwards.
- A picture moved by a script looks like a still picture that swells. It is cheaper, and the weaker one by eye.
- Not tried, since the first way worked: a first frame to follow, and frame by frame.
- **Spent: US$0.77** of 2. The prices are worked out from the tokens used and rates read on other sites than the services' own, so they are near, not exact.

**The owner's run, 2026-12-19:** "Sitting 8 all worked". The log shows all five played.

**In the game:** five effects in the owner's Desk folder **From words**, each one large particle of 1.6 m, 3 seconds long, three times over. Made by `tools/words/to-desk.mjs` in the probe's folder, outside this repo; each reads back the same, with its packed copy in agreement.

| | Do | Should see |
|---|---|---|
| 1 | In the F5 window, open the Desk's folder **From words** | Five effects: Smoke 1 to 3, Burst 1 and 2 |
| 2 | Open **Smoke 1 the games own**, press **Try in Game**, then the same with **Smoke 2 from words** | **Look:** does Smoke 2 move like one puff of smoke, as Smoke 1 does? |
| 3 | The same with **Smoke 3 one picture moved** | **Look:** is Smoke 2 better than Smoke 3? |
| 4 | **Burst 1 from words**, then **Burst 2 one picture moved** | **Look:** does Burst 1 move like one burst of magic? |

## Picture sheets in the game

The two tests X3 Pictures waits on (the design, "From a modder's questions"):

| Question | How the test answers it |
|---|---|
| Which tile does each texture animation show when? (TAM_Speed and TAM_LifeTime, the latter asked about by a modder for an 8 by 8 sheet with initialFrame 1 and speed 11) | One large, still particle shows a sheet of 64 numbered tiles for 8 s, once in each of four settings. A picture of the game each second shows the number in view |
| Is a picture sheet (.xbm) taken anew after a swap, with no restart? And a particle system in a file of its own (.particle)? | Version 2 of the archive has the sheet in red, each tile marked B, and the .particle tinted green. After the swap, red tiles and a green tint say yes |

**Build:** EDGEfx picture sheets 0.2.0, in `Projects\EDGEfx_Probe` (`tools/build-sheets.mjs`, `tools/sheet.html`, `apps/edgefx-sheets`). Made from `q116_v_disintegration`, one billboard of the generic particle material, values changed only. The sheets are EDGEfx's own.

**By script, 2026-12-18:** both versions read back as written, every emitter's packed copy agrees with its readable side, and the sheet, its 8 by 8 grid, each animation and the tints are as asked. The app ran outside the game with stand-ins: one archive in, five animations, the swap, two more, 63 pictures.

**The first run, 2026-12-19, the owner's, on 0.1.0:** it ran to Done, and 64 pictures show an empty wall. The test's particle was asked for with `initialParticleCount` alone. Of 602 of the game's emitters looked at, one sets that, and none has only that: most likely the game does not use it (not proven). The particle's size over its life was also a curve that had not been looked at.

**Changed in 0.2.0:** each setting plays twice, side by side: started by a burst of one, as the game's own fires have, and by a steady rate held to one at a time. Their size is constant. Two checks play first: the base effect's own particles made large, and the same with the numbered sheet. So an empty picture says where it goes wrong. By script: all files read back with those values, each packed copy agreeing; the app ran with stand-ins, 72 pictures.

**The second run, 2026-12-19, the owner's, on 0.2.0, game 2.51:** everything was drawn. The tile in view, for a particle that lives 8 s (started by a burst; by a rate it is the same, a moment later):

| Setting | 0.3 s | 1 s | 2 s | 3 s | 4 s | 5 s | 6 s | 7 s | 7.8 s |
|---|---|---|---|---|---|---|---|---|---|
| TAM_Speed, speed 2 | 1 | 2 | 4 | 6 | 8 | 10 | 11 | 13 | 15 |
| TAM_LifeTime, speed 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TAM_LifeTime, speed 64 | 4 | 9 | 17 | 24 | 32 | 40 | 47 | 55 | 61 |
| TAM_LifeTime, speed 11, first frame 1 | 1 | 2 | 4 | 5 | 6 | 7 | 9 | 10 | 11 |

- **Tiles run from the top left, along each row, then down, counted from 0.** One tile at a time: no blend between two was seen.
- **TAM_Speed:** first frame + speed × seconds.
- **TAM_LifeTime:** first frame + speed × the share of its life that is over. So its speed is how many pictures it goes through: 64 plays an 8 by 8 sheet once, 11 only its first eleven. What it does past the last tile was not tried.
- **In the game's own files:** 1,004 emitters of this mode in the library, fire and smoke effects: 147 play their whole sheet, 754 a part of it, 103 have a speed above the number of tiles.
- **A changed sheet (.xbm) is taken anew after a swap, with no restart:** red tiles, each with its B.
- **So is a particle system in a file of its own (.particle):** green, and with the new sheet.
- **Both ways of starting a lone particle work:** one burst of 1, or a rate held by the most at once.

**Before:** the game with REDnode, REDswap and Codeware, a save loaded, V standing still somewhere with 3 m free in front, against something dark if you can. `Projects\EDGEfx_Probe\apps` is one of REDnode's Development folders already.

| | Do | Should see |
|---|---|---|
| 1 | In the Mod Manager, switch **EDGEfx picture sheets** on, allow it to swap archives and to use REDnode's tools, and open it | Its window, "0.2.0 ready" |
| 2 | Press **Run the test**, close the overlay, and keep V and the camera still until the log says **Done** (a little over a minute) | Pink squares, then many numbered tiles, for 2 s each. Then two numbered squares side by side, five times, and twice more after "Version 2 swapped in". It puts `edgefx_sheets.archive` in the game's `archive/pc/mod` |
| 3 | Tell EDGEfx's session it is done | The session reads the pictures from the app's data folder and writes what each animation showed here |
| 4 | Only if a picture could not be taken: **Look:** after the swap, were the tiles red with a B on each, and was the last square green? | |

## Change an effect

**Build:** EDGEfx 0.0.13 (`edgefx-0.0.13.vsix`), with its app for REDnode 0.2.0.

**By script, 2026-12-18:** unit tests for each change and for saving (78 tests in all); `npm run smoke`, 40 of 40, makes a Desk copy twice the size through **Change...** and sees it saved, version 2; `npm run smoke:mcp`, 17 of 17, changes size and hue through `fx_change` and checks the copy still agrees with itself; `tools/probes/change-check.mjs`: copies of 487 effects, every change at once, 2,497 emitters changed, none broken, 44 left as they were with their reasons. **Not tried:** what any change looks like in the game.

**The owner's run, 2026-12-19, on 0.0.17, in the F5 window:** "Test 5 all worked, except something odd with step 6." EDGEfx's log has Test Sparks played five times: as it was, and after each of the four changes. Step 6 opened the report's source, and beside it an empty preview named "Preview Untitled-1": the report was Markdown for VS Code's preview to show. Two things asked for: a new name for an effect on the Desk, and a colour wheel in place of a number. All three are in 0.0.18, with a test of their own below.

**Before:** EDGEfx 0.0.14, with the app in the game as in the test below. The game running, a save loaded.

| | Do | Should see |
|---|---|---|
| 1 | Find `lib sparks impact small` and clone `lib_sparks_impact_small_02` to the Desk, as **Test Sparks**. Press **Play Live** on its page | The sparks, as the game's own |
| 2 | Press **Change...**, **Bigger or smaller**, type `3`, **Every emitter**. Then **Play Live** | **Look:** are the sparks about three times as big? |
| 3 | **Change...**, **More or fewer**, `4`, then play it | **Look:** about four times as many? |
| 4 | **Change...**, **Hue**, `0.5`, then play it | **Look:** another colour, such as blue in place of orange? |
| 5 | **Change...**, **Live longer or shorter**, `3`, then play it | **Look:** do they stay longer before they go? |
| 6 | Press **Check the Packed Copy** on the page | Every emitter agrees with its packed copy |
| 7 | Remove **Test Sparks** from the Desk | Gone |

## The colour wheel, a new name and the report

**Build:** EDGEfx 0.0.18.

**What the number does:** fire, smoke, sparks and lightning take their colour from heat, so only their hue can be turned. It adds: of the game's own effects with a red name, the fires turn by 0.95 to 0.97, which takes orange back to red, and lightning by 0.32. So a picked colour becomes the turn from about 0.07 (fire's orange) or 0.65 (lightning's blue) to its hue. **Seen in the game on 2026-12-19:** green came out green, so it is the right way round.

**By script, 2026-12-19:** 84 unit tests; `npm run smoke`, 58 of 58, opens the report and reads it, opens the wheel, takes blue by name, saves and plays it, and gives a Desk effect another name and back.

| | Do | Should see |
|---|---|---|
| 1 | On the Desk, right-click **lib_fire_medium copy**, **Rename...** (or press F2), and type `Green Fire` | The Desk and its page say **Green Fire** |
| 2 | On its page press **Colour...** | A colour wheel, with the colour it has now beside the new one |
| 3 | Drag on the wheel, then press the green square, and **Save and Play** | **Look:** are the flames green, and not purple or pink? Its light stays orange |
| 4 | **Colour...** again, pick a red on the wheel, **Save and Play** | **Look:** are they red? |
| 5 | Press **Check the Packed Copy** | **Look:** a report beside it that you can read, with no source and no empty window? |

## The light, and the Blackwall's colours

**Build:** EDGEfx 0.0.19.

**The question, the owner's:** can EDGEfx recolour the Blackwall effect, as on some weapons and in Songbird's attack near the end of the game?

**What the files say, 2026-12-19:** 171 effects have "blackwall" in their path. Their particles are drawn with materials of their own (`blackwall_dynamic`, `blackwall_voxelize`, `blackwall_horizon_cover`, `blackwall_onscreen`, `blackwall_onscreen_assembly`), and each has its colours as plain settings: a red, 255, 88, 128, and in some a blue, 90, 109, 198. Most emitters name neither and take them from the material. The sparks around it are the usual lightning and fire materials, whose hue turns.

| Part | Where | Can EDGEfx change its colour? |
|---|---|---|
| On those hit in the attack | `q306_black_wall_character`, its `_upload`, `black_wall_activate_npc_v1` and `_v2`, and the drone's and Minotaur's | On disk, every emitter |
| On the hands and the screen | `q306_songbird_use_black_wall`, `q306_player_use_black_wall_hand`, `blackwall_use_force`, `blackwall_force_screen` | On disk, every emitter that shows a colour |
| The submachine gun with it (`midnight_borg4a`) | Its trail, impact and muzzle effects | On disk, all but their refraction and shells |
| Blackwall on a character's own skin, clothes or eyes | Materials on the model (`blackwall_blendable_*`), not effects | No |
| Panels and icons | `.inkwidget` files | No |

A copy plays where it is asked to. For the game itself to show the new colour, the changed files have to take the place of the game's own, at the same paths, in a mod. **EDGEfx cannot put one in a project that way yet:** a clone always gets a path of its own. (It can since 0.0.20, below.)

**By script, 2026-12-19:** 25 effects of the attack and the gun cloned, turned blue and read back, in 5.5 s: 22 changed, and 3 have no particles. One emitter of `blackwall_use_force` disagrees with its packed copy, as the game's own does. 87 unit tests.

**The owner's run, 2026-12-19, on 0.0.19:** all five steps worked, the light and the Blackwall effects in blue.

| | Do | Should see |
|---|---|---|
| 1 | On **Green Fire**'s page, **Colour...**, a blue, **Save and Play** | **Look:** is the light on the ground blue too? |
| 2 | Find `blackwall dynamic example ground`, and play it | **Look:** does the Blackwall show in front of V, in red? |
| 3 | Clone it to the Desk, **Colour...**, a blue, **Save and Play** | **Look:** is it blue where it was red? Which colour do its blue parts have now? |
| 4 | The same with `blackwall_force_screen`, which covers the screen. **Stop** is in VS Code | **Look:** is it blue? |
| 5 | The same with `q306_black_wall_character`, made for a person | **Look:** does anything show without one, and is it blue? |

## In place of the game's own, a group, and tabs that come back

**Build:** EDGEfx 0.0.20.

**How it works:** a mod's file at one of the game's own paths is played in place of the game's. The particle systems inside get names of their own, under `edgefx\own\`, since other effects of the game carry the same ones under the old names. A group is made from the game's own files each time, so another colour later starts clean.

**By script, 2026-12-19:** 90 unit tests; `npm run smoke`, 66 of 66: a Desk copy put in place of the game's own, four found effects recoloured into the project as a group, and after a window reload the effect's, the group's and the report's tabs are back. **Not seen in the game:** whether it plays the replaced ones.

| | Do | Should see |
|---|---|---|
| 1 | Open an effect's page, then run **Developer: Reload Window** in the test window | Its tab is there, with the effect in it |
| 2 | Open a REDcode project for the mod. In Effects find `q306 black wall` and press the palette icon on top of the view, **Recolour All Found as a Group...** | A page with 17 effects, all ticked |
| 3 | Find `blackwall force`, press the icon again. Do it again for `borg4` | 25 on the same page |
| 4 | Pick a colour, leave **in place of the game's own**, press **Recolour** | Each row says what was changed; those with no colour say so. The Project view has the rest, marked "in place of the game's own" |
| 5 | Pack and install the project with REDcode as any other, and start the game | The mod is on |
| 6 | Fire the Blackwall submachine gun (`midnight_borg4a`), if V has it | **Look:** are its trail and impacts in your colour? |
| 7 | Load a save near Songbird's attack at the end, or another place the game uses these effects | **Look:** is the attack in your colour? What is still red? |

**The owner's run, 2026-12-19, on 0.0.20:** "5d all worked", and the looks in the game saved for another time: the owner has neither the gun nor a save near the attack. Also: the group went into the project without asking, and it was not clear at first what had come of it. 0.0.21 asks, below.

## Where a group goes, and folders on the Desk

**Build:** EDGEfx 0.0.21.

**By script, 2026-12-19:** 92 unit tests; `npm run smoke`, 70 of 70: a group of four asks where it goes, lands in a folder on the Desk, and the whole folder then goes into the project in place of the game's own.

| | Do | Should see |
|---|---|---|
| 1 | Find some effects, **Recolour All Found as a Group...**, pick a colour and press **Recolour** | It asks where the new ones go |
| 2 | Pick **On the Desk, in a folder**, and give it a name | **Look:** is it clear what was made and where? The folder opens on the Desk, and a message says the same |
| 3 | Open one from the folder, change it, play it | It is an effect like any other on the Desk |
| 4 | Right-click the folder, **Replace the Game's Own in the Project...** | One question for all, then they are in the project |
| 5 | In the Project view, select several with Ctrl or Shift, and press the bin on one | One question for all of them, then they are gone |

## Try in Game, Solo and Where V looks

**Build:** EDGEfx 0.0.15, from F5 or `edgefx-0.0.15.vsix`, with its app for REDnode 0.2.1.

**By script, 2026-12-18:** unit tests for Solo, the packing, the app's swap and its look along the camera, with stand-ins (73 in all); `npm run smoke`, 39 of 39, sees Solo and a Desk copy's Play pack EDGEfx's archive with the real REDbridge, send the swap, and play under `edgefx\try\`; over all of `lib_fire_medium`'s seven emitters, the copies the check reads still agree with themselves. **Not tried:** any of it in the game.

**The first run, 2026-12-19, the owner's, on 0.0.13:** "Sitting 2 all works but I have some observations."

| Seen | Why | Changed in 0.0.14 |
|---|---|---|
| The copy on the Desk, played from its row after a Solo, showed only the Solo's part | **Not known.** The copy was whole: on the Desk and as sent to the game, every value is the game's own but its two names. The log has the right file swapped in and played, twice. What was new: an archive of the same name with another path inside. The swap that passed on 2026-12-15 kept the path | Whatever is tried plays under one path, `edgefx\try\playing.effect`, so each try is the kind of swap that passed. **Whether that cures it is not seen yet** |
| No way to see how to stop an effect played from its row | Stop was only in the row's menu and on the page | While something plays, **Stop** is in the status bar with the effect's name, on each row and in each view's title |
| Not clear what **Solo in the Game** does | Its name | It is **Play Only This**, with a line above the emitters that says what it does |

Also in 0.0.14: the app for REDnode is copied to one folder for every version, so an update no longer asks for a new one.

**By script, 2026-12-19, on 0.0.14:** 80 unit tests; `npm run smoke`, 44 of 44, sees a Solo and then the copy swapped in and played under the one path, Stop in the status bar and on the copy's row, and the app at its fixed place; `npm run smoke:mcp`, 17 of 17.

**Later the same day, the owner's word:**

| Seen | Why | Changed in 0.0.15 |
|---|---|---|
| Where V looks, on 0.0.13: V looked up at a wall, and the effect played on the ground | **Not known.** The setting reaches the game, and the object the effect plays from is not put on the ground. Left: the aim, or a wall with nothing solid behind its picture. The app already said whether the look met anything, and EDGEfx did not pass it on | The aim is the game's own crosshair line (`GetActiveCameraForward`). The page says how far away it met something, how far up V looked, and when it met nothing; the app logs the same |
| Play Only This on the third emitter, on 0.0.14, "seemed to play the full effect", "but it could just be me not seeing it properly" | **Not known.** The file sent last was read back: the other six make no particles, on both sides. The log has five presses in three seconds, since no button showed it was pressed | A press shows, and one goes to the game at a time. [One part alone, in pictures](#one-part-alone-in-pictures) settles what the game draws |

**By script, 2026-12-19, on 0.0.15:** 81 unit tests; `npm run smoke`, 51 of 51; `npm run smoke:mcp`, 17 of 17.

**The owner's run, 2026-12-19, on 0.0.17, in the F5 window:** "Test 4 all worked from what I could tell." The logs agree:

| Step | In the logs |
|---|---|
| 3, Where V looks | "V looks 20 degrees up", "Static 6.5 m away": it met a wall |
| 4, one part | The copy, "only heat" |
| 5, the whole copy after it | The whole copy, swapped in under the same path. Heat alone has no flames, so flames after it are the new version |

So a swap shows the new version under one path. Why the first runs failed is still not known: the aim and the path both changed since.

**Before:** EDGEfx 0.0.15, in the F5 window or installed. The game with REDnode, REDswap and Codeware, a save loaded, V near a wall. In REDnode's Development folders, `%LOCALAPPDATA%\EDGEfx\rednode` (written out in full) in place of the folder from 0.0.13.

| | Do | Should see |
|---|---|---|
| 1 | In the Mod Manager, see that **EDGEfx** is on and may swap archives | One EDGEfx app, 0.2.1 |
| 2 | Open `lib_fire_medium`'s page and press **Play Live** | The fire 4 m in front of V, as before |
| 3 | Set **Where** to **Where V looks**, look up at a wall and press **Play Live** | The page says how far away, and how many degrees up. **Look:** does the fire burn on the wall, where V looks? |
| 4 | Set **Where** back to **In front of V**. On the page, press **Play This** on the second emitter, **heat** | The page says only heat plays. **Look:** are the flames gone, with only shimmering air or nothing, and the light on the ground? |
| 5 | Clone `lib_fire_medium` to the Desk, and press the play button on its row there | **Look:** does your whole copy burn, as the game's own did, and not only the part from step 4? |
| 6 | Press **Stop** in the status bar | **Look:** is the fire gone? |
| 7 | Remove the copy from the Desk | Gone. `edgefx_try.archive` stays in the game's `archive/pc/mod`, holding only that copy: delete it when you like |

## One part alone, in pictures

**The question:** is a fire with six of its seven emitters silenced drawn with one, and does a swap show the new version? Two runs by eye said different things.

**Build:** EDGEfx one part alone 0.1.0, in `Projects\EDGEfx_Probe` beside the repos. It holds changed copies of a game effect, so it stays out of every repo.

It plays the fire seven times at one spot and takes four pictures of each: the game's own; a whole copy, one part and no parts, each under a path of its own that is never swapped; then one path swapped from one part to the whole and back.

| The pictures show | Then |
|---|---|
| One part differs from the whole, swapped or not | Play Only This works, and the part looks much like the fire |
| One part differs only where it is never swapped | The game keeps the old version after a swap: a question for REDnode |
| One part never differs | Silencing an emitter does not reach what the game plays |

**By script, 2026-12-19:** every file read back with the rates asked for, its packed copy agreeing; the app ran outside the game with stand-ins, 29 pictures.

**Run by the owner on 2026-12-19, game 2.51, all seven, four pictures each.** Flame is the share of the middle of the picture that is bright with it, the mean of four and their range:

| Played | Flame, % | |
|---|---|---|
| The game's own | 8.4 (6.7 to 11.0) | |
| A whole copy, never swapped | 8.3 (6.9 to 10.3) | The same fire |
| One part (fire_area_sucked), never swapped | 4.8 (3.1 to 6.1) | Thinner, but still the body of the fire |
| No parts | 0 (0 to 0) | Only the light on the ground and the wall |
| One part, swapped in | 5.5 (4.4 to 6.1) | |
| The whole fire, swapped in over it | 6.4 (4.2 to 8.0) | Between the two |
| One part again, swapped in | 5.5 (5.1 to 6.2) | |

- **Silencing an emitter reaches what the game draws.** With every part silenced, no flame is left. So Play Only This plays one part.
- **This part looks much like the whole fire.** That is enough to explain "seemed to play the full effect", and it may be why a whole copy looked like the Solo before it.
- **The swap is not settled by these pictures:** the means point the right way, but the ranges overlap. A part that looks nothing like fire tells them apart at a glance: `heat`, in the test above.

**Before:** the game with REDnode, REDswap and Codeware, a save loaded, V somewhere dark if you can, looking level, with 4 m free in front.

| | Do | Should see |
|---|---|---|
| 1 | In the Mod Manager, switch **EDGEfx one part alone** on, allow it to swap archives and to use REDnode's tools, and open it | Its window, "0.1.0 ready" |
| 2 | Press **Run the test**, close the overlay, and keep V and the camera still until the log says **Done** (about 40 s) | A fire, seven times. It puts `edgefx_part.archive` and `edgefx_part_fixed.archive` in the game's `archive/pc/mod` |
| 3 | Tell the EDGEfx session it is done | The session reads the pictures |

## The page's buttons

**Names:** since 0.0.29, at the owner's word, **Play in the Game** is **Play Live** and **Play Only This** is **Play This**. The steps on this page have the new names, the results the ones of their day.

**Build:** EDGEfx 0.0.15. The pattern is in `media/buttons.css`, a file of its own so other EDGE tools can take it once the owner agrees it.

**By script, 2026-12-19:** `npm run smoke` points at a button, holds it down and reads its colours; clicks one by script and times how long it shows; presses one five times quickly and sees one request; and sees what plays stay lit until Stop.

**The owner, 2026-12-19, on 0.0.15:** "The buttons look good." Two changes asked for, made in 0.0.16: the border's pulse after a press is a blink of 0.15 s, where it took 0.9 s; and a press shows by its fill only, with no inner shadow, since the theme is flat. Then, on 0.0.16: the effects after a press twice as fast, and lasting only as long as work that really takes time. The button need not tell that its task works, "since we have progress indicators in notifications for that": it shows "it reacted to the click as quickly as possible", in a video of scripted presses too. So in 0.0.17 a click, a hand's or a script's, changes fill and border at once for 0.1 s, and nothing else; work that takes over a second shows in a notification. **On 0.0.17: "Yes, the click feels right".** The pattern is agreed for the other EDGE tools.

| | Do | Should see |
|---|---|---|
| 1 | On an effect's page, point at a plain button, then at **Play Live** | **Look:** do they light up in yellow? |
| 2 | Press and hold one, then let go beside it | **Look:** does its fill change while you hold it? |
| 3 | With the game running, press **Play This** on an emitter | **Look:** does it flash at once, and then stay lit while it plays? |
| 4 | Press **Copy the Path** | **Look:** is it clear that the press took effect? |

## Assistants (MCP)

**Added in 0.0.27, 2026-12-19, at the owner's word:** `fx_create` and `fx_picture`. By script (`tools/smoke/mcp.mjs`, 30 of 30, with a stand-in for the image service): an effect without words costs nothing; one from words draws once and says what it cost; a taken name, a copy of the game's with words, and an emitter that is not there are refused before anything is drawn; the key is in no answer. Found while building it: `fx_play` with a file did not know the file's game path, so an effect with a picture of its own would have played without it. Fixed.

**By hand, `fx_create`: pass, 2026-12-19, on 0.0.29, the owner's run.** Claude Code made an orange burst of magic and played it. `fx_picture` is not tried by hand. Step B costs about $0.11 at OpenAI.

| | Do | Should see |
|---|---|---|
| A | Start a new Claude Code session and type `/mcp` | `edgefx` with eleven tools |
| B | Ask it: "Create a new effect for my Cyberpunk mod: a burst of orange magic with curling sparks, 2 metres wide. Draw its picture." | It names the price and asks you first. After about a minute the effect is on your Desk |
| C | With the game running, ask it to play that effect | **Look:** does the burst play, with its own picture, in orange? |

**Build:** EDGEfx 0.0.10 or later (`npm run package`).

**By script, 2026-12-18:** `npm run smoke:mcp` runs the server over stdio as an assistant does, with the real REDbridge and game files: 14 of 14 checks, every tool called, with a Desk, Library and project of its own. `fx_play` was called with no game, and said so. `npm run smoke` sees the extension put the server in its place: 35 of 35. **Not tried:** Claude Code itself, VS Code's own agents, and `fx_play` in the game.

**Before:** EDGEfx 0.0.10 installed. Claude Code. For step 5, the game with REDnode and EDGEfx's app, as for Play Live.

| | Do | Should see |
|---|---|---|
| 1 | In EDGEfx's Effects view, `...`, **Connect an Assistant (MCP)...**, **Connect Claude Code** | "EDGEfx is connected to Claude Code" |
| 2 | Start a new Claude Code session. Type `/mcp` | `edgefx` with eight tools |
| 3 | Ask it: "Find a looping steam effect with sound and describe it" | It answers with an effect from the game and what it plays, without asking you first |
| 4 | Ask it: "Clone it to my Desk as Test Steam" | It asks you first. Then **Test Steam** on EDGEfx's Desk in VS Code |
| 5 | With the game running, ask it to play the effect, then to stop it | It asks you first each time. **Look:** does it play in front of V, and stop? |
| 6 | Remove **Test Steam** from the Desk | Gone |

## Check the packed copy

**Build:** EDGEfx 0.0.13 (`edgefx-0.0.13.vsix`, from `npm run package`).

**By script, 2026-12-18:** unit tests for its verdicts and words (7 tests); `npm run smoke` presses it on `lib_fire_medium`'s page and sees its report open, 34 of 34 checks; `tools/probes/check-all.mjs` over all 10,011 effect and particle files of game 2.51: 27,332 emitters agree byte for byte, 15,317 but for rounding, 1,759 may agree, 372 disagree, 24 not checked.

**By script, EDGEweb's nightly run of 2026-12-19, on `edgefx-0.0.30.vsix` with the real REDcode and REDbridge 0.24.0:** steps 1 to 3 as expected. 7 of 7 emitters agree on `lib_fire_medium`, five byte for byte and two but for the last bits (the report's words before 0.0.31); on `q113_fake_shoots` 1 of 2 disagrees, with the life times as written below; and a Desk copy picked from disk gets its report, named after the file. Step 4 is open.

**Before:** EDGEfx 0.0.9 installed, with REDcode. The game is not needed.

| | Do | Should see |
|---|---|---|
| 1 | Open `lib_fire_medium`'s page and press **Check the Packed Copy** | A report beside it: "The game plays what the editor shows, for all 7 emitters", and a table of the seven |
| 2 | Find `q113 fake shoots` and right-click `q113_fake_shoots`, **Check the Packed Copy** | "The game does not play what the editor shows, for 1 of 2 emitters", and under **trails_fake**: Life time, 0.4 to 0.7 s in the editor, 0.5 to 1 s in the game |
| 3 | In the Effects view's `...` menu, **Check an Effect File...**, and pick any `.effect` on disk, such as one in a REDcode project | Its report, named after the file |
| 4 | Read one report through | **Look:** would a modder who knows WolvenKit understand what disagrees and why it matters? |

## Signs in the air

A probe for an idea of the owner's, for a mod of theirs: V draws a sign in the air with a finger, and a neon, electric or burning line follows the finger and stays.

**What the game's files say, 2026-12-17:** 194 of the 4,382 effects have an emitter drawn as a ribbon. A skid mark is the simplest: its particles live 30 s and never move, so the ribbon joins each particle to the next, along the wheel's path. No module makes particles on a mesh's surface. 435 effects change an object's own material over time, which is the other way to make a sign appear, from a mesh made for it.

**Build:** EDGEfx signs in the air 0.3.0, in `Projects\EDGEfx_Probe` beside the repos. It holds changed copies of game effects, so it stays out of every repo. No emitter or module was added: only values changed, on both sides of each emitter.

| Look | Made from | Changed |
|---|---|---|
| Neon | The glowing ribbon of the heavy machine gun's bullet trail | Lives 10 s in place of 0.11 s, 60 a second, 3 cm wide, blue |
| Lightning 1 | The ribbon of the mantis blades' electric trail | Lives 10 s in place of 0.1 s, 60 a second, 15 cm wide, pale blue |
| Lightning 2 | The neon's ribbon, with a picture of a bolt | 15 cm wide. A second way, in case the first does not show |
| Fire | An orange ribbon, and the flames of the library's small fire | The flames live 8 to 10 s and stay where they are lit |

**By script, 2026-12-17:** the files read back with the values asked for, and each emitter's packed copy agrees with its readable side. The app ran outside the game with stand-ins for it.

**The first run, 2026-12-17, the owner's, on 0.1.0:** "Very promising start! It looks like the concept will work."

| Seen | Why | Changed in 0.2.0 |
|---|---|---|
| A heart and a star drew themselves in the air and stayed | An effect's particles stay where they were made when the effect is moved (`UpdateTransform`, 23 to 30 times a second) | |
| Only the first half showed while drawing. The second half showed later | The ribbon's picture is stretched once over its whole length, and fades to nothing at one end (measured in the picture). So half of it could not be seen. That it is the only reason is not shown yet | A picture that is the same all along |
| The lightning drew nothing | Most likely: its emitter makes particles for 0.12 s and then stops | Every ribbon's emitter goes on for as long as the effect plays |
| V's fists drew nothing | The app's own mistake: it asked for the hand's place in a way the game refused, and stopped there. The hand was never tried | Asked for with `api.$out` |

**Before:** the game with REDnode 0.78.1 or later and Codeware, a save loaded, V somewhere dark with about 4 m free in front. `Projects\EDGEfx_Probe\apps` is already one of REDnode's Development folders.

**The second run, 2026-12-17, the owner's, on 0.2.0:** "It all seems to work as written." By the app's log, with the game's own attachment to the slot `fx_right_hand` (the app's way of following the hand was not needed):

| Step | Run |
|---|---|
| 2 to 5, the heart and the star in neon, both lightnings, the burning heart | Yes. So the faded picture was why half the ribbon showed late, and the emitter that stops was why the lightning drew nothing |
| 6, neon from V's right hand | Yes |
| 7, **Lift the pen**, and 9, fire from the hand | Not pressed |

**Lifting the pen, 2026-12-18, the owner's run on 0.2.0: failed.** "The line kept drawing." Most likely: to draw for as long as the pen moves, each ribbon's emitter runs without end, and Lift the pen only ends the effect's loop; the emitter goes on until the effect's 12 s are over. **Changed in 0.3.0:** each effect has a switch of its own, `edgefx_pen_up`, which the app sets when the pen is lifted (`SetBlackboardValue`), and which turns its particle count to none, as the game's exhausts follow the throttle. And `Neon, 2 s`, the way planned for V's own animation, draws for 2 s and stops by itself. Not run.

**The third run, 2026-12-19, the owner's, on 0.3.0: passed.** The log has neon on the hand, the pen lifted 8 s later, and the 2 s line. So there are two ways to end a line and leave it standing: a switch from outside (`SetBlackboardValue` on a value the emitter's birth rate is multiplied by), and an emitter that runs once for a set time.

**What it means for a mod:** a sign can be drawn by V's own animation, with an effect attached to a slot on the hand. Next: the tip of the index finger (bone `RightHandIndex3`), and an animation from the owner.

### The owner's clip, on the fingertip

**Built 2026-12-24.** The owner's clip `draw_test` (project Finger Draw Test, made in REDcode from words, on V's woman skeleton, 4.97 s): V reaches out and draws a triangle with her fingertip. Read from the clip's model: the fingertip's triangle runs from about 1.9 to 3.4 s; the owner's timing is **2.0 s to 3.33 s**. Playing a clip on V with REDnode's workspot call was proven in the REDcode and EDGEanim session.

The clip comes from the owner's project: REDcode's **Pack & Play** puts it in the game at `finger_draw_test\anims\draw_test\draw_test.anims`, and again after it changes. The probe's `tools/build-finger.mjs` makes `edgefx_finger.archive` with only the lines (two archives with the same clip would leave which one plays to load order): five effects (neon, two lightnings, fire in two) whose particles start 2.0 s into a timeline with no loop and draw for 1.33 s, once, then live 10 s. The app `edgefx-finger` (the probe's development folder, 0.1.1) writes a workspot on V's skeleton with the clip before each play, plays it on V, and starts the line with her. Two ways: **on the fingertip**, attached to the slot `fx_right_hand` shifted to the fingertip as V's live bones give it just before the drawing (the way a mod would ship); and **following**, the app moving the line to the fingertip as fast as the bones answer (a check that cannot be off by the slot's turn).

**Before:** the game with REDnode, a save with V (woman's body) standing in the open with room in front of her. In VS Code, **Pack & Play** the Finger Draw Test project. After the clip changes: **Pack & Play** again, then **Add the test archive** again in the app, and the next play has the new clip, with no save loaded (the owner's run, 2026-12-24). In the Mod Manager (F10), switch on **EDGEfx finger drawing**, allow its permissions, and open its window.

| | Do | Should see |
|---|---|---|
| 1 | **Add the test archive** | The log: 1 swapped in |
| 2 | **Neon: on the fingertip** | V reaches out and draws a triangle. The log: attached, with the shift. **Look:** does a neon line follow her fingertip through the triangle, from when it starts to when it closes? |
| 3 | Watch for 10 s | **Look:** does the triangle stay where it was drawn, and not follow her hand away after 3.33 s? |
| 4 | **Stop V**, then **Neon: following** | The same triangle. **Look:** is this line on the fingertip too, and in the same place as in step 2? |
| 5 | **Stop V**, then each of **Lightning 1**, **Lightning 2** and **Fire: on the fingertip**, with **Stop V** between | **Look:** which looks do you like for the mod? |
| 6 | **Clear**, **Stop V** | The lines are gone and V walks again |

**Run 1, 2026-12-28, on edgefx-finger 0.1.2.** The owner's page: Pass on all six steps, no notes (the game's log has Neon, Fire and Lightning 1 on the fingertip from 2026-12-24, no "following" and no Lightning 2). **EDGEweb's run in the game** the same night (REDnode 0.105.3; three Neon runs, Lightning 1, Lightning 2, Fire; its handoff answer on the page): steps 1, 3 and 6 as expected. **Not as expected, step 2, in all four looks:** a stray stroke before the first corner, then the line follows the finger along the sides, then stops about a third of the way up the last side, so the triangle does not close. Step 4: the app moved the line 6 times in 1.63 s (a bone read takes about 0.27 s), so the shape is lost; it cannot serve as a check. The run is not marked passed. Two causes read from the log, not proven: the line attached at 2.12 to 2.32 s, after it had started at 2.0 s, so its first strokes were drawn before it reached the fingertip; and its clock ran about 0.2 to 0.3 s ahead of the clip, which starts later than useWorkspot answers, so it began and ended early. **0.1.3, after:** attached at once when the line starts, with the fingertip's shift measured in every run (−0.144, 0.026, 0.012 m), no bone read; the line starts a set lag after the clip is asked for, 0.25 s, with buttons for 0.15 and 0.35 s to set it by eye. Run 2 asks for it.

**Run 2, EDGEweb's run in the game on 0.1.3**, the same night: the stray stroke is gone. A lag of 0.15 s starts the line right at the first corner (Neon, Fire, Lightning 2) and it ended just short of it; 0.25 s started a third down the first side and drew that side twice near its start. The triangle stays when V walks away. **0.1.4:** lag 0.15 s, and the lines draw until 3.40 s (`DRAWS` 1.40 in `build-finger.mjs`, the archive rebuilt). **EDGEweb's Neon play on 0.1.4:** the triangle closes, the end meeting the start with a step of about a line's width. Its top is a short flat edge, as in runs 1 and 2: the clip's own ease at its start and end, which only a change to the clip would sharpen. With a gun in V's hand it does not close (the grip changes the pose), so the steps now ask for her weapon put away. Run 3 on the page: the same steps, with only the choice of look left to the owner.

**Passed by EDGEweb's run, 2026-12-28, on edgefx-finger 0.1.4** (run 3; the owner's rule of that day: EDGEweb's runs pass tests): steps 1, 2, 3 and 5 as expected, with V's weapon put away. Step 4, the look, needs no answer: the owner's word on 2026-12-29, "These are just experiments right now. I might make a new effect for my mod." What the mod would need next is in the design: the effect started from a frame of the clip (an animation event), with the line's timing from these runs (from 2.0 s, to 3.40 s, the clip about 0.15 s behind the call that starts it).

| | Do | Should see |
|---|---|---|
| 1 | In the Mod Manager, switch **EDGEfx signs in the air** on and open it. Press **Add the test archive** | The log's first line says 0.3.0, then "Add: 1 swapped" |
| 2 | Press **Neon: V's hand**, close the overlay and walk a few steps | A line behind V's right hand |
| 3 | Open the overlay and press **Lift the pen**. Close it and walk on at once | **Look:** did the line stop where you lifted the pen, with nothing drawn after it? **Look:** did the line before it stay a while? |
| 4 | Press **Neon, 2 s: V's hand**, close the overlay and walk on, without lifting the pen | **Look:** did it draw for about 2 s and then stop by itself, the line staying? |
| 5 | Press **Clear** | Every line is gone |

## P-F, files: written back with nothing lost

Run by a script on 2026-12-15, with REDbridge 0.23.0 and game 2.51. No file was played in the game.

| | |
|---|---|
| Files | All 91 `.effect` and `.particle` files under `base\fx\_library\` |
| Steps | Each file to JSON, the JSON back to a game file, that file to JSON again, and the two JSONs compared |
| Values | The same in all 91 |
| Bytes | The same in 4. The other 87 came out a different size, with the same values |
| Failed | None |

## P-F play and P-P: the probe in the game

**Build:** EDGEfx probe 0.1.0, 2026-12-15, in `Projects\EDGEfx_Probe` beside the repos. It holds changed copies of a game effect, so it stays out of every repo. The files were read back and hold what was asked; the app ran outside the game with stand-in functions only.

It plays copies of one small impact spark from the game's effects library, under names of their own:

| Copy | Changed | Tells |
|---|---|---|
| Original | Nothing | Whether a clone plays at all |
| Hue | The material's hue, to the value in the game's own blue version | Whether colour can be changed in the material |
| Size, modules only | Size times 4 in the readable modules | With the next one: which of the two the game plays |
| Size, both | Size times 4 in the modules and in the packed copy | |
| Swap | Version 1: nothing. Version 2: blue, and size times 4 in both | P-P |

**Before:** REDnode 0.41.1 or later with REDswap, and the game closed or running.

| | Do | Should see |
|---|---|---|
| 1 | In REDnode's Settings panel, under **Development folders**, add `E:\Modding\Cyberpunk 2077\Projects\EDGEfx_Probe\apps` | **EDGEfx probe** in the Mod Manager, marked **DEV** |
| 2 | Load a save. Stand somewhere dark and open, with 4 m free in front of V. Start **EDGEfx probe** and allow its archives permission | Its window, with "ready" in the log |
| 3 | Press **1 Add the test archive**. This writes `edgefx_probe.archive` into the game's `archive\pc\mod` | "1 swapped" in the log |
| 4 | Press **2 Play the four copies** | Four places in front of V, a burst at each every second for 15 s. The log says "4 of 4" |
| 5 | **Look:** does the first from the left (Original) show orange or red sparks? | |
| 6 | **Look:** is the second (Hue) blue? | |
| 7 | **Look:** are the third's sparks (Size, modules only) clearly bigger than the first's? | |
| 8 | **Look:** are the fourth's sparks (Size, both) clearly bigger than the first's? | |
| 9 | Press **3 Play the swap copy** | The same small sparks as Original, in one place |
| 10 | Press **4 Swap in version 2**, without leaving the game | "1 swapped" in the log |
| 11 | Press **5 Play the swap copy again** | A burst every second |
| 12 | **Look:** is it now blue and bigger? | |

**What the answers mean**

| Seen | Then |
|---|---|
| 7 no, 8 yes | The game plays the packed copy: EDGEfx must write it |
| 7 yes, 8 yes | The game reads the modules: the packed copy can be left alone |
| 7 no, 8 no | Neither is the whole story; read further before building |
| 12 yes | P-P passes: a change can be seen without a restart |
| 12 no, 8 yes | The game kept the old effect after the swap: a question for REDnode |

**Result, 2026-12-15: run by the owner, all 12 steps, on game 2.51.** Everything went as written, except step 7: the third sparks looked the same as the first. The test was made to tell the two apart there, so that is an answer and not a fault.

| Step | Answer |
|---|---|
| 5 Original shows orange or red sparks | Yes |
| 6 Hue is blue | Yes |
| 7 Size, modules only, is bigger | **No**, the same as Original |
| 8 Size, both, is bigger | Yes |
| 12 After the swap, blue and bigger | Yes |

| It shows | |
|---|---|
| A clone under its own names plays | With REDnode's own calls, nothing added to REDnode |
| **The game plays the packed copy** | Tried with size only. A change in the modules alone does not show |
| Colour can be changed in the material | Only the material's hue was changed, and it showed; the packed copy was left as it was |
| **A changed effect plays after a swap, with no restart** | The log has each swap at about 0.14 s (136 and 140 ms) |

**After:** with the game closed, remove `edgefx_probe.archive` from `archive\pc\mod`, and the development folder from REDnode's settings.

**Not covered:** ten effects of different kinds played beside the game's own (the rest of P-F); stopping an effect that loops; changes other than size and hue.

## P-F play: ten effects

**Build:** EDGEfx ten effects 0.3.0, 2026-12-15, in `Projects\EDGEfx_Probe` beside the repos, never in one. Each copy was written whole by EDGEfx: new names, and every packed byte from its own packer, not copied from the game. The copies with four times the particles were changed by EDGEfx's "how many". The files were read back and hold what was asked; the app ran outside the game with stand-in functions only.

**Before:** REDnode 0.78.1 or later and Codeware. The development folder from the first probe still added in REDnode. A save loaded, V in a dark, open place with about 15 m free in front. Each press plays in front of where V stands then. The sides are never the same particle for particle, since the game rolls them anew: judge the kind, the size, the colour and the pace.

| | Do | Should see |
|---|---|---|
| 1 | In the Mod Manager, allow **EDGEfx ten effects** to swap archives, and start it | Its window, with "0.3.0 ready" in the log |
| 2 | Press **Add the test archive**. It takes the place of the first probe's file in the game's `archive\pc\mod` | "1 swapped" in the log |
| 3 | Press **1 Impact sparks** | **Look:** do the left and the second look the same? **Look:** does the third have clearly more sparks? |
| 4 | Press **2 Fire** | **Look:** do the left and the second look the same? **Look:** is the third clearly thicker? |
| 5 | Press **3 Steam** | **Look:** do the left and the second look the same? **Look:** is the third clearly thicker? |
| 6 | Press **4 Cold vapour, lying flat** | **Look:** do the left and the second look the same? **Look:** is the third clearly thicker? |
| 7 | Press **5 Incense smoke, a thin trail** | **Look:** do the two look the same? |
| 8 | Press **6 Flies** | **Look:** do the left and the second look the same? **Look:** does the third have clearly more flies? |
| 9 | Press **7 Torn paper**. It plays four times | **Look:** do the left and the second look the same? **Look:** does the third have clearly more scraps? |
| 10 | Press **8 Grenade explosion (loud)**. It plays four times, 12 m away | **Look:** do the two look the same? |
| 11 | Press **9 Targeting laser, a beam** | **Look:** do the two look the same? |
| 12 | Press **10 Broken cable, sparks that set off sparks** | **Look:** do the left and the second look the same? **Look:** does the third have clearly more sparks? |
| 13 | Press **2 Fire**, wait a few seconds, press **End softly** | **Look:** do all three fires die down by themselves? |
| 14 | Press **2 Fire** again, wait a few seconds, press **Stop at once** | **Look:** are all three gone at once? |

**First try, 2026-12-15, 0.1.0, stopped at step 3 by the app's own faults:**

| Seen | Why | In 0.2.0 |
|---|---|---|
| Sparks on the far left only | The archives permission was not allowed yet, so the copies were not in the game. The app played all the same | It plays nothing until the archive is in |
| (in the log) An effect could not be stopped: its game object was gone within a second | The game lets go of an effect's handle soon after it starts, and REDnode held it only weakly, since the game held it too when it was handed over | The app keeps each handle in a game object of its own, as the game's scripts do. Not tried yet |
| The log was below the window's edge | The window had REDnode's default height | The window is taller, and the log fills what is left |

If one shows nothing at all, on the left either, say so: that effect needs something the test does not give it.

**Second try, 2026-12-15, 0.2.0, run by the owner on game 2.51:**

| Effect | The copy looks the same as the game's own | Four times as many shows |
|---|---|---|
| Impact sparks | Yes | Yes ("bigger") |
| Fire, steam, cold vapour, torn paper, broken cable | Yes | Yes |
| Grenade explosion | Yes | Not part of the test |
| Flies | Seen, but the groups could not be told apart: they are small and fast | The same |
| Incense smoke | Nothing seen on either side | Not part of the test |
| Targeting laser | Nothing seen on either side; the app failed with an error | Not part of the test |
| Ending and stopping the fire | Could not work in 0.2.0 | |

**What the log showed:** an effect's handle is gone before REDnode's very next call, so keeping it afterwards, as 0.2.0 tried, comes too late. Without it an effect cannot be ended, stopped or aimed. Whether the game also ends a loop nobody holds is not known; it would explain the incense, which needs some seconds to grow. 0.3.0 lets the game's own script operation for playing effects spawn the effect and keep its handle in one call.

**Third try, 2026-12-15, 0.3.0, steps 1, 2, 7, 11, 13 and 14, run by the owner:**

| Step | Answer |
|---|---|
| 7 Incense: two trails that look the same | Yes |
| 11 Targeting laser: two beams that look the same | Yes |
| 13 End softly: the fires burn until then, and die down by themselves | **Not sure:** it looked the same as Stop at once. The log says all three were asked |
| 14 Stop at once: all three gone at once | Yes |

The fire may be the wrong effect to judge step 13 by: its loop is 2 s long and most of its flames live about a second, so there is little left to die down. The steam's particles live 15 to 17 s, so a soft end should show there. Not tried.

| It shows | |
|---|---|
| EDGEfx's copies play as the game's own do | Nine of ten kinds, with every packed byte EDGEfx's own: flat and mesh particles, trails, beams, particles that set off others, light, sound and decals beside them |
| "How many" shows in the game | On six of the seven it was tried on; the flies could not be judged |
| An effect can be aimed and stopped from REDnode | Only where one of the game's own script operations plays it and keeps its handle. Called directly, the handle is lost at once |

**After:** as for the first probe.

**Not covered:** screen effects; effects on an entity; a change to anything but how many.
