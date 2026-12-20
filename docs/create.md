---
title: Create a new effect
---

# Create a new effect

**Create**, at the top of EDGEfx's side bar, makes a new effect. Start from a plain effect with one picture, from one of ten of the game's effects, or from a description that OpenAI draws a picture for. The new effect goes on your **Desk** and its page opens. From there you change it, colour it and play it in the game.

**EDGEfx: New Effect**, in the Command Palette, opens Create too. The book button on Create's title bar opens this page.

When the side bar first opens, Create may be short. Drag its lower edge down to see the whole form.

![The Create view before an OpenAI key is set: Describe it, Start from, Colour, Metres across, Seconds, Name, the notice with Add Key..., and Create](assets/shots/create-add-key.webp)

## The form

| | |
|---|---|
| **Describe it** | What it looks like, such as `a burst of blue magic with curling sparks`. As you type, **Start from** and **Colour** follow your words, until you pick one yourself |
| **Start from** | How it plays, or an effect of the game's to begin with ([below](#start-from)) |
| **Colour** | **As it is**, or one of eight: red, orange, yellow, green, cyan, blue, purple, pink. Every other colour is on the colour wheel, with **Colour...** on the effect's page |
| **Metres across** | How wide it is: 0.01 to 50 m, 1.5 at first. Only for the plain starts |
| **Seconds** | How long each picture plays, from its start to its end: 0.1 to 60 s, 2 at first. Only for the plain starts |
| **Name** | Picked for you when you leave it empty: the first words of your description that say something, such as **Green Smoke Rising Vent** for `green smoke rising from a vent`. If the Desk has that name already, a number is added. With no description, a plain start is called **New Effect**, and a copy of the game's takes its start's name, such as **Fire small**. A name you type yourself must not be on the Desk already |
| **Generate** | Draws a picture sheet from your words, then makes the effect with it. **It costs money**: point at the button and its tooltip says about how much (about $0.11) |
| **Create** | Makes the effect at once, for free, with no picture drawn. A plain start gets a puff of the game's smoke as its picture. A copy of the game's keeps its own pictures |

**Generate** needs a description, and shows only for the plain starts. When EDGEfx knows no OpenAI key can be used, a notice is in its place ([below](#your-openai-key)). **Create** is always there.

After an effect is made, the name is emptied and your words stay, so you can make another one from them.

![The Create view with "green smoke rising from a vent" described: Start from has turned to Rising, again and again, and Colour to Green, by themselves. Below them the Generate and Create buttons](assets/shots/create-filled.webp)

## Start from

**Plain, with one picture.** One emitter, which plays one picture sheet over its life.

| Start | How it plays |
|---|---|
| **One burst** | One picture, as wide as **Metres across**, that plays once |
| **One spot, again and again** | Pictures in one spot, one after another, until it is stopped |
| **Many at once, scattered** | Fourteen small ones around one spot, once |
| **Rising, again and again** | They climb as they play, like smoke from a vent, until it is stopped |

**A copy of the game's.** One of the game's effects as the game has it, with all its parts and the game's own pictures. What each one looks like is read from its name in the game's files:

| Start | |
|---|---|
| **Fire, small**, **Fire, medium**, **Fire, large** | The game's library fires |
| **Smoke, rising slowly** | Smoke that rises slowly indoors |
| **Steam, pouring** | Steam pouring out |
| **Dust, kicked up** | A puff of dust |
| **Sparks, welding** | Welding sparks |
| **Sparks, from a hit** | Small sparks from a hit |
| **Electricity** | An electric effect from a quest |
| **Explosion, small** | A small explosion |

For a copy of the game's, **Metres across**, **Seconds** and **Generate** are hidden. To have a new picture drawn for one of its parts, make it first, then press **Picture...** on that part and **From Words...** ([Another picture](picture.html)). A colour picked here is put on it as **Colour...** would. If it cannot take the colour, a message says so and it keeps its own.

Any other effect of the game's: find it in **Effects** and press **Clone to the Desk** on its page ([The Desk, the Project and the Library](desk-library.html)).

## What you get

The new effect is on your Desk, with a page of its own like the game's effects have. An effect made with **Generate** shows its own picture on its emitter.

![The page of Green Smoke Rising Vent, made from those words, with its own 8 by 8 picture on its emitter. The white dots are a stand-in picture from EDGEfx's own test, not one drawn by OpenAI](assets/shots/created-effect.webp)

From its page you can:

- play it in the running game with **Play Live**, and stop it with **Stop** ([Play in the game](play.html))
- make it bigger, more, longer or faster with **Change...**, and give it any colour with **Colour...** ([Change an effect](change.html))
- give any part another picture with **Picture...** ([Another picture](picture.html))

On its row on the Desk, **Add to Project** puts it in your REDcode project and **Add to Library** keeps it in the EDGE Library ([The Desk, the Project and the Library](desk-library.html)).

## Try it

These are the steps the owner ran in the game before this release ("Create, and From Words" in [the tests](testing.html#create-and-from-words)), with the free ones first. Play Live needs the game running with REDnode and EDGEfx's small app ([Play in the game](play.html)).

**Free: no key, nothing paid.**

| | Do | You should see |
|---|---|---|
| 1 | Open EDGEfx's side bar | **Create** on top. If it is short, drag its lower edge down |
| 2 | Leave **Describe it** empty. Pick **Rising, again and again** and **Green**, and press **Create** | The effect's page opens, and the effect is on your Desk |
| 3 | Press **Play Live** | Green smoke keeps rising in front of V, one puff after another, with no gaps |
| 4 | Do the same with **Many at once, scattered** | Many small puffs around one spot |

**With your own OpenAI key: steps 5 and 7 cost about $0.11 each.**

| | Do | You should see |
|---|---|---|
| 5 | Type `a burst of purple magic with curling sparks`. You picked **Start from** and **Colour** yourself in steps 2 to 4, so your words no longer change them: pick **One burst** and **Purple** by hand. Point at **Generate** to read the price, then press it. The first time, REDcode asks whether EDGEfx may use your key: **Allow** | A notification shows the picture being drawn. After about a minute the effect's page opens, with its picture |
| 6 | **Play Live** | Something like what you described, in purple, in the game |
| 7 | Pick **Fire, small** and press **Create**. On its first part press **Picture...**, then **From Words...**. Describe a flame and press **Generate** | After about a minute your picture plays in the box on top, and is under **Made from your words** |
| 8 | **Save and Play** | The fire, still a fire, with your flames in it |

![The Picture page of a small fire's first part, with From Words... open: "a licking flame" described, Make a sheet of 64 pictures, one motion, the Generate button, and Made from your words below. The white dots are a stand-in picture from EDGEfx's own test](assets/shots/from-words.webp)

An assistant can make effects too, through EDGEfx's MCP server, with the tool `fx_create`. The tool tells the assistant to name the price and get your yes before it draws ([Assistants](assistants.html)).

## Your OpenAI key

EDGEfx keeps no key of its own. It asks REDcode for it: REDcode keeps it, in its **Keys** view. The first time EDGEfx asks, REDcode asks you whether EDGEfx may use it.

When a key cannot be used, Create shows a notice in place of **Generate**:

| Create says | The button | What it does |
|---|---|---|
| You need a key of your own, from platform.openai.com | **Add Key...** | REDcode asks you for the key |
| You told REDcode that EDGEfx may not use your key | **Show Keys** | Opens REDcode's Keys view, where you can change that |
| Pictures from words need a newer REDcode | **Show REDcode** | Opens REDcode in the Extensions view, to update it |

**Create** works without a key.

## What a picture from words costs

OpenAI draws it, a paid service, with your own key. Nothing else in EDGEfx costs money.

| | Price | Where |
|---|---|---|
| A sheet of 64 pictures | about $0.11 | **Generate** in Create, or **From Words...** in **Picture...** |
| One picture | about $0.05 | **From Words...** in **Picture...** only |

- **Each press of Generate draws once, and OpenAI charges you for it.** The price in the tooltip was worked out from what EDGEfx's own trial used on 2026-12-19. It is near, not exact. Your OpenAI account has the real figure.
- Drawing a sheet takes about a minute. A notification shows it.
- While one is being drawn, another press draws nothing: EDGEfx says a picture is being made already.
- Only your description goes to OpenAI, with your key to pay for it.
- In Create, a picture is drawn only after EDGEfx has checked that the effect can be made, so a failure there costs nothing.

## Where pictures are kept

**Every picture is kept**, since you paid for it, in `%LOCALAPPDATA%\EDGEfx\made`:

| File | What it is |
|---|---|
| `<name>-<date>_as_it_came.png` | The picture as OpenAI sent it |
| `<name>-<date>_8x8.png` | The same, made ready as a sheet: brightness is its shape and colour, the black is clear, and each frame fades out towards the edge of its cell. A single picture ends in `_1x1.png` |
| `<name>-<date>.json` | Your words, the date and the model it was drawn with |

**Picture...** shows them all under **Made from your words**, for any effect, to use again for free. If Create could not make the effect after the picture was drawn, the message says where the picture is kept.

The sheet is drawn in white and grey. The colour is the effect's own, so you can change it later without a new picture.

## Not in this version

- Adding parts to an effect, or taking them away. A later version adds them.
- Screen effects. Create makes effects in the world only.
