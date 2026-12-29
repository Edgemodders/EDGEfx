---
title: Things to try
---

# Things to try

Ten short recipes to learn EDGEfx by doing. Each one comes from a test that passed before the first release, in [the tests](testing.html): the steps are the test's, and the results are what the owner saw. Where a step was tried only by script, or not at all, the recipe says so.

| | Recipe | You learn | Costs | Game needed |
|---|---|---|---|---|
| 1 | [A blue fire](#1-a-blue-fire) | Clone, the colour wheel, Play Live | Free | Yes |
| 2 | [Faster, bigger sparks](#2-faster-bigger-sparks) | **Change...** | Free | Yes |
| 3 | [One part alone](#3-one-part-alone) | **Play This** | Free | Yes |
| 4 | [Rising smoke, with no words](#4-rising-smoke-with-no-words) | **Create**, the plain starts | Free | Yes |
| 5 | [A burst of magic from words](#5-a-burst-of-magic-from-words) | **Generate** | About $0.11 | Yes |
| 6 | [Your own image as a picture](#6-your-own-image-as-a-picture) | **Picture...** | Free | Yes |
| 7 | [Green muzzle flashes for every pistol](#7-green-muzzle-flashes-for-every-pistol) | A group, in place of the game's own | Free | Yes |
| 8 | [The Blackwall in another colour](#8-the-blackwall-in-another-colour) | A group in a Desk folder | Free | Yes |
| 9 | [Fix a file whose changes do not show](#9-fix-a-file-whose-changes-do-not-show) | **Check the Packed Copy**, **Fix** | Free | No |
| 10 | [Ask Claude Code to make and play an effect](#10-ask-claude-code-to-make-and-play-an-effect) | The assistant tools | About $0.11 | Yes |

Only recipes 5 and 10 cost money: OpenAI draws their pictures, on a key of your own. Nothing else in EDGEfx costs anything.

## Before you start

**In VS Code:** EDGEfx, with REDcode, which reads the game's files. Click EDGEfx's icon in the bar at the side. The first time, it reads the game's effects, in about 20 seconds.

![EDGEfx's side bar: Create, Desk, Project, Library, and the game's 4,382 effects by kind](assets/shots/effects-list.webp)

**To find an effect**, press the magnifying glass on top of **Effects**, **Search...**, type some words and press Enter. It leaves the effects that have every word, such as `lib fire medium`. **Clear the Search**, beside it, brings the whole list back.

**To narrow what a view shows**, press the funnel, **Filter...**, on top of any of the views. It keeps the rows with every word as you typed it in their name or path, such as `badlands`, and keeps the folders and kinds they are in. It never adds a row: in **Effects** it narrows the search's hits, or the whole list. While a filter is on, the funnel is filled and a line above the rows says what the search and the filter keep, such as `Search "lib fire medium": 4 found · Filter "badlands": 1 of 4`. **Clear the Filter** takes it off; clearing one of the two keeps the other.

![The Search box with lib fire medium typed](assets/shots/find.webp)

A click on an effect opens its page: what it plays in plain words, its timeline, and each of its emitters. An emitter makes one part of the effect.

![The page of the game's lib_fire_medium, with Play Live, its timeline and its emitters](assets/shots/effect-page.webp)

**To play effects in the game** (every recipe but 9): the game with REDnode 0.78.1 or later and Codeware 1.14 or later, a save loaded, and V somewhere open, dark if you can. Then, once:

1. On any effect's page press **Play Live**. EDGEfx says its small app is not running in the game. Press **Install App**, then **Install App** in the question. The game can stay open.
2. Press **Play Live** again. The first time after each start of the game, REDnode asks in its **Editor request** window: press **Allow**.
3. For copies of your own and for **Play This**: in REDnode's Mod Manager (**F10**, the **REDNODE** tab, then **Mod Manager**), allow **EDGEfx** to swap archives.

![At the bottom right, the notice that EDGEfx's small app for REDnode is not running in the game, with Install App and How to Play Live](assets/shots/install-app.webp)

More in [Play in the game](play.html). To see the game without alt+tab, set its **Video** settings to **Windowed** and put it beside VS Code. Or close the game and press **Game Tab** on the page, which starts the game in a tab beside it. **Game Tab** shows only when your REDcode has **Run Game in Tab** (REDcode 0.10.20 or later).

![An effect's page with Game Tab beside Play Live and Stop](assets/shots/game-tab-button.webp)

**To stop what plays:** **Stop** in the status bar at the bottom of VS Code, with the effect's name. It is also on the page, and beside each effect when you point at it.

## 1. A blue fire

Make a copy of one of the game's fires and turn it blue.

**You need:** the game running, with EDGEfx's app allowed to swap archives.

1. Find `lib fire medium`. Point at `lib_fire_medium`, press the plus (**Clone to the Desk**), type `My Blue Fire` and press Enter.

   ![The box asking for the copy's name, with My Blue Fire typed](assets/shots/clone-name.webp)

2. **My Blue Fire** is on the Desk, and its page opens. Press **Play Live**. The fire burns about 4 m in front of V, as the game's own.
3. Press **Colour...** on the page. Press the blue square (point at a square to see its name), or drag on the wheel.

   ![The colour wheel on My Blue Fire's page: the wheel, Brightness, nine colours, and Save and Play](assets/shots/colour-wheel.webp)

4. Press **Save and Play**.

**You should see:** blue flames, and blue light on the ground around them.

![My Blue Fire playing: Stop My Blue Fire in the status bar](assets/shots/play-controls.webp)

**Good to know:**

- The game's own fire is not changed. Your copy plays under a path of its own.
- Fire, smoke, sparks and lightning take their colour from heat, so EDGEfx turns their hue as near to your colour as it goes. They cannot be made white or grey.
- Green and red work too: both were tried.
- **Keep it:** point at it on the Desk and press **Add to Project**, to put it in the project open in REDcode. Or **Add to Library**, to keep it for any project. [The Desk, the Project and the Library](desk-library.html) has the rest.

![The Desk, the Project view and the Library view, with My Blue Fire in the Library](assets/shots/desk-project-library.webp)

## 2. Faster, bigger sparks

Change a copy in plain terms: faster, bigger, more.

**You need:** the game running, with EDGEfx's app allowed to swap archives.

1. Find `lib sparks impact small`. Clone `lib_sparks_impact_small_02` to the Desk as `Fast Sparks`, and press **Play Live**. The sparks play as the game's own.
2. Press **Change...**, pick **Faster or slower**, type `3`, and pick **Every emitter**. Press **Play Live**.

   ![The Change list: Bigger or smaller, More or fewer, Live longer or shorter, Faster or slower, Colour, on a wheel](assets/shots/change-menu.webp)

3. **Change...**, **Bigger or smaller**, `3`, **Every emitter**, then **Play Live**.
4. **Change...**, **More or fewer**, `4`, **Every emitter**, then **Play Live**.
5. **Change...**, **Live longer or shorter**, `3`, **Every emitter**, then **Play Live**.

**You should see:** after step 2, the sparks fly out faster and further. After step 3, about three times as big. After step 4, about four times as many. After step 5, they stay longer before they go. (In the owner's runs, steps 3 to 5 were tried on another copy of the same sparks, without step 2 before them.)

**Good to know:**

- The number is how many times: `2` is twice, `0.5` half.
- When an effect has more than one emitter, it asks which: **Every emitter**, or one of them.
- Each change is saved at once. To go back, change it again the other way, such as `0.5` after `2`.
- Each change goes into both copies of the settings, the one editors show and the one the game plays. **Check the Packed Copy** on the page says they agree. [Change an effect](change.html) has the details.

## 3. One part alone

See what each part of an effect adds.

**You need:** the game running, with EDGEfx's app allowed to swap archives.

1. Open `lib_fire_medium`'s page.
2. Under **Emitters**, press **Play This** on the second one, **heat**.

**You should see:** the page says only heat plays. The flames are gone. There is only shimmering air, or nothing, and the light on the ground.

Press **Play Live** afterwards to see the whole fire again. Try **Play This** on the other emitters too.

**Good to know:**

- **Play This** changes nothing in the effect. It plays a copy whose other emitters make no particles. Its lights, sounds and decals still play.
- To try it, EDGEfx puts that copy in its own archive, `edgefx_try.archive`, in the game's `archive\pc\mod`. It holds only what was tried last, and stays there until you delete it.
- Set **Where** to **Where V looks** to play an effect on the wall or floor V looks at.

## 4. Rising smoke, with no words

Make a new effect from a plain start, for free.

**You need:** the game running, with EDGEfx's app allowed to swap archives.

1. Open **Create**, at the top of EDGEfx's side bar. If it is short, drag its lower edge down.
2. Leave **Describe it** empty. Set **Start from** to **Rising, again and again**, and **Colour** to **Green**.
3. Press **Create**, not **Generate**. The new effect goes on the Desk and its page opens.
4. Press **Play Live**.
5. Do it again with **Start from** set to **Many at once, scattered**.

![The Create view with "green smoke rising from a vent" described: Start from has turned to Rising, again and again, and Colour to Green, by themselves. Below them the Generate and Create buttons](assets/shots/create-filled.webp)

**You should see:** after step 4, green smoke that keeps rising, one puff after another, with no gaps, until you press **Stop**. After step 5, many small puffs around one spot.

**Good to know:**

- **Create** draws nothing and costs nothing. A plain start gets a puff of the game's smoke as its picture. Give it another with **Picture...** (recipe 6).
- **Start from** also has ten effects of the game's: fires, smoke, steam, dust, sparks, electricity and an explosion, with all their parts.
- [Create a new effect](create.html) has every choice.

## 5. A burst of magic from words

Describe an effect, and have its picture drawn.

**You need:** the game running, with EDGEfx's app allowed to swap archives, and an OpenAI key of your own, from platform.openai.com. **This costs about $0.11 at OpenAI**, on your key.

1. Open **Create**. Until a key is set, it says so: press **Add Key...**. EDGEfx keeps no key of its own: REDcode keeps it, in its **Keys** view.

   ![The Create view before an OpenAI key is set: Describe it, Start from, Colour, Metres across, Seconds, Name, the notice with Add Key..., and Create](assets/shots/create-add-key.webp)

2. In **Describe it**, type `a burst of purple magic with curling sparks`. As you type, **Start from** turns to **One burst** and **Colour** to **Purple**. Your words set them only until you pick one yourself: after recipe 4, pick **One burst** and **Purple** by hand.
3. Point at **Generate**: its tooltip says the price. Press it. The first time, REDcode asks whether EDGEfx may use your key: press **Allow**.
4. After about a minute the new effect's page opens, with its picture.
5. Press **Play Live**.

**You should see:** a burst that looks like what you described, in purple.

![The page of another effect made from words, Green Smoke Rising Vent, with its own picture on its emitter. The white dots are a stand-in picture from EDGEfx's own test, not one drawn by OpenAI](assets/shots/created-effect.webp)

**Also try** (another $0.11): set **Start from** to **Fire, small** and press **Create**. On its first part press **Picture...**, then **From Words...**. Describe a flame, keep **a sheet of 64 pictures, one motion**, and press **Generate**. After about a minute your picture plays on top. Press **Save and Play**: the fire still looks like a fire, with your flames in it.

![The Picture page with From Words... open: a licking flame described, a sheet of 64 pictures, one motion, Generate, and Made from your words below. The white dots are a stand-in picture from EDGEfx's own test](assets/shots/from-words.webp)

**Good to know:**

- Each press of **Generate** draws once, and costs you each time. A second press while one is drawing does nothing.
- In **Picture...**, **From Words...** can also make **one picture**, for about $0.05.
- Only your description goes to OpenAI, with your key to pay for it.
- Every picture is kept in `%LOCALAPPDATA%\EDGEfx\made`. **Picture...** offers them again under **Made from your words**, for any effect, for free.
- The picture is drawn in white and grey. The colour is the effect's, so you can change it later with **Colour...**, without a new picture.

## 6. Your own image as a picture

Draw a part of a fire with an image of your own.

**You need:** the game running, with EDGEfx's app allowed to swap archives. A picture file with a bold, filled shape on black, or on nothing, such as a heart: thin lines get lost on a lick only 25 to 50 cm across.

1. Clone `lib_fire_medium` to the Desk as `Picture Fire`.
2. On the sixth emitter, **fire_lick**, press **Picture...**. A page opens beside the effect's page: the picture it has now, playing, and a gallery of the game's sheets that fit.
3. Press **Use an Image of Your Own...** and pick your file.
4. Set **Plays** to **one picture, at random**, and press **Save**.
5. Press **Play This** on **fire_lick**, stand about 2 m away, and wait a few seconds: a lick starts 2 to 5 s in.

**You should see:** your picture, in the fire's colours.

![The Picture page for an emitter: the preview, Columns, Rows, Plays, Save and Play, Use an Image of Your Own..., From Words..., and the game's sheets that fit (blanked in this picture)](assets/shots/picture-page.webp)

**Also try:** on the fourth emitter, **fire_main**, press **Picture...**, click `fx_smoke_puff_8x8` in the gallery, then **Save and Play**. There are puffs among the flames, in the fire's amber (a fire colours whatever it draws by its heat, so they are not grey). **Play This** on that emitter shows the puffs alone.

**Good to know:**

- A fire's material reads a picture's brightness and shape, not its colours. Your image's bright parts burn and its clear parts are clear. If nothing in it is clear, its dark parts are.
- A sheet of many pictures works too: set **Columns** and **Rows**, or put the grid in the file's name, such as `smoke_4x4.png`.
- Your image goes along with the effect. After **Add to Project**, the mod's `fx` folder has `picture_fire.effect` and `picture_fire_picture.xbm`.
- [Another picture](picture.html) has the rest.

## 7. Green muzzle flashes for every pistol

Recolour many of the game's effects at once, and have the game play yours in place of its own.

**You need:** a REDcode project for a test mod, open in REDcode. V with any pistol.

1. Find `w pistol muzzle`. Press the palette icon on top of the **Effects** view, **Recolour All Found as a Group...**. A page opens with the effects found, all ticked: 52 in game 2.51.
2. Pick green, and press **Recolour**.
3. It asks where the new ones go. Pick **In** *your project*, **in place of the game's own**.
4. Each row says what was changed. The Project view has 44 effects, marked "in place of the game's own". The other 8 have no colour to change, and say so.
5. Pack and install the project with REDcode, and load a save.
6. Draw a pistol and fire it, somewhere dark if you can.

**You should see:** a green muzzle flash.

![The Recolour a group page: the colour wheel, and effects ticked, each saying what was changed. Here four fire effects, not the pistols' flashes](assets/shots/recolour-group.webp)

When you are done, take the mod out of the game again.

**Good to know:**

- The game's own files are never changed. Your mod puts files at the game's own paths, so the game plays them everywhere it played its own.
- Each search adds to the page that is open. Find more and press the palette again to add them.
- Any single copy on the Desk can go the same way: right-click it, **Replace the Game's Own in the Project...**.

## 8. The Blackwall in another colour

The Blackwall's effects, in a colour of your own: first one as a copy, then a whole group.

**You need:** the game running, with EDGEfx's app allowed to swap archives. For part B, a REDcode project open.

**A. One effect, as a copy**

1. Find `blackwall dynamic example ground`, and press **Play Live**. The Blackwall shows in front of V, in red.
2. Clone it to the Desk. On its page press **Colour...**, pick a blue, and **Save and Play**.

**You should see:** blue where it was red.

**B. A group, in place of the game's own**

1. Find `q306 black wall` and press the palette icon on top of **Effects**: a page with 17 effects, all ticked.
2. Find `blackwall force` and press the palette again. Then `borg4`. The same page has 25.
3. Pick a colour and press **Recolour**. Pick **On the Desk, in a folder**, and give the folder a name.
4. The folder opens on the Desk. Open any effect in it to play or change it, as any other.
5. Right-click the folder, **Replace the Game's Own in the Project...**. One question for all, then they are in the project.

![The Desk with the folder a group went into, here Recoloured green, holding 4 effects](assets/shots/desk-folder.webp)

**Not tried in the game:** whether the game shows part B's colour in Songbird's attack and on the Blackwall submachine gun. Nobody had the gun or a save near the attack. Recipe 7 shows the game does play effects put in place of its own.

**Good to know:** Blackwall on a character's own skin, clothes or eyes is a material on the model, and panels and icons are not effects. EDGEfx cannot change those.

## 9. Fix a file whose changes do not show

A file can look right in your editor and play differently in the game. Each setting is kept twice: once for editors, and once packed, for the game. The game plays only the packed one.

**You need:** nothing but VS Code. The game is not needed.

For comparison, one that agrees: on `lib_fire_medium`'s page, **Check the Packed Copy** says so for all 7 emitters (passed by script).

![The report for lib_fire_medium beside its page: the game plays what the editor shows, for all 7 emitters](assets/shots/check-agrees.webp)

1. Find `q113 fake shoots`. Right-click `q113_fake_shoots`, **Check the Packed Copy**. A report opens beside it: "The game does not play what the editor shows, for 1 of 2 emitters". Under **trails_fake**, Life time is 0.4 to 0.7 s in the editor and 0.5 to 1 s in the game.
2. Read it through: what differs, why, and what to do.
3. Clone `q113_fake_shoots` to the Desk as `Shoots`. Check the copy: right-click it on the Desk, **Check the Packed Copy**. The same report, now with a **Fix** button.

   ![The report for a copy of q113_fake_shoots: 1 of 2 emitters differ, the life time in the editor and in the game, Why, What to do, and Fix](assets/shots/check-differs.webp)

4. Press **Fix**.

**You should see:** "The game plays what the editor shows, for all 2 emitters".

![The same report after Fix: the game plays what the editor shows, for all 2 emitters](assets/shots/check-fixed.webp)

**Try it on your own files:** in the **Effects** view's `...` menu, **Check an Effect File...**, and pick any `.effect` or `.particle` file, such as one in your WolvenKit project. For a file that agrees, the report says so for every emitter. (A file picked from disk this way passed by script only, not by hand.) **Fix** saves that file in place, so keep a copy first if you want the old one.

**Good to know:**

- The game's own files have no **Fix**: clone the effect first, and fix the copy.
- That the fixed copy then plays 0.4 to 0.7 s in the game is not tried: nobody has played it.
- Everything EDGEfx changes goes into both copies, so its own changes never need **Fix**.
- [Check what the game plays](check.html) says what each verdict means, and what **Fix** cannot do yet.

## 10. Ask Claude Code to make and play an effect

EDGEfx has tools for AI assistants. Claude Code can find, read, make, change and play effects with you.

**You need:** Claude Code. The game running, with EDGEfx's app allowed to swap archives. **The picture in step 3 costs about $0.11 at OpenAI**, on your key.

1. In the **Effects** view's `...` menu, **Connect an Assistant (MCP)...**, then **Connect Claude Code**.
2. Start a new Claude Code session, in your project's folder (the one with the `.cpmodproj` file), so its effects go there. Type `/mcp`: it lists `edgefx` with thirteen tools.
3. Ask it: "Create a new effect for my Cyberpunk mod: a burst of orange magic with curling sparks, 2 metres wide. Draw its picture." It names the price and asks you first. After about a minute the effect is on your Desk.
4. Ask it to play that effect.

**You should see:** the burst, with its own picture, in orange.

**More to ask:** "Find a looping steam effect with sound and describe it". "Clone it to my Desk as Test Steam". "Play it, then stop it".

**Good to know:**

- EDGEfx marks the tools that copy, make, change or play something, so Claude Code asks you before each, and so before every picture that costs money. It did in the owner's runs. That it asks in every permission mode is from the code only: unverified.
- Leave out "Draw its picture" and it makes a plain effect for free. (Tried by script only.)
- [Assistants (MCP)](assistants.html) lists the thirteen tools.

## What is not in it yet

Not in this first release: adding or removing an effect's parts (a later version adds them), each setting by hand, changes over a particle's life, and screen effects.
