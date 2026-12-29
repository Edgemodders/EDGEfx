---
title: API for other extensions
---

# EDGEfx's API for other extensions

Another VS Code extension can make, change and play an effect through EDGEfx. EDGEfactory's effect blocks use it. It does what the Create view, **Change...**, **Try in Game** and **From Words** do, with three differences:

- **The caller's own folder.** `create` and `change` write only into the folder `into`, laid out as the Desk is (`<name>.effect.asset\source\archive\...`). Nothing goes onto EDGEfx's Desk. A result is never written over: a name already in `into` gets a number.
- **Nothing costs money.** The caller asks an image service itself, with the words `sheetPrompt` gives, then makes the picture ready with `readySheet`.
- **Errors in words** a modder can read, such as "The game is not running with REDnode." or "EDGEfx's app in the game is 0.2.1; this EDGEfx needs 0.2.2."

## Finding it

```ts
const fx = vscode.extensions.getExtension('edgemodders.edgefx');
const api = fx && (fx.isActive ? fx.exports : await fx.activate());
if (!api || api.apiVersion !== 1) { /* say EDGEfx is missing or too old */ }
```

EDGEfx needs REDcode, which reads the game's files. `play` also needs the game running with REDnode and EDGEfx's app.

## The calls

| Call | Answers | What it does |
|---|---|---|
| `apiVersion` | `1` | Changes only when a call changes in a way that breaks a caller |
| `version` | EDGEfx's version | |
| `starts()` | `{ id, label, takesPicture }[]` | What an effect can start from: four plain ones (`once`, `steady`, `many`, `rising`), which take a picture, and ten of the game's effects, which bring their own |
| `sheetPrompt(words, kind)` | a string | The words to send to an image service, for a sheet of 8 by 8 pictures (`'sheet'`) or one picture (`'one'`) |
| `readySheet(file, kind, into)` | `{ file, columns, rows }` | Makes the picture that came back into one an effect can use: black around the subject made clear, each cell faded to its edge. Writes `<name>_8x8.png` (or `_1x1`) into `into`. A PNG; another format needs REDcode |
| `create({ name, start, colour?, metres?, seconds?, picture?, into })` | `{ file, gamePath, sheet?, note? }` | A new effect in `into`. `picture` (`{ file, columns, rows }`) goes with a plain start only. `colour` is a word such as `blue` or `#3080ff`. Defaults: 1.5 metres, 2 seconds |
| `change(file, changes, into)` | `{ file, gamePath, said, note? }` | A changed copy of `file` in `into`; `file` stays as it is. Each change is `{ what: 'size' \| 'count' \| 'life' \| 'speed', times }`, `{ what: 'colour', colour }` or `{ what: 'hue', shift }`. `said` says what changed, in words |
| `play(file, { where?, ahead? })` | where it plays, in words | Try in Game: packs `file` into EDGEfx's own archive, swaps it into the running game and plays it in front of V (`ahead` metres) or where V looks (`where: 'look'`), until `stop` |
| `stop()` | whether anything played | |

`file` in `change` and `play` is a file `create` or `change` answered.

## A sheet's pictures

`sheet` in `create`'s answer says how the picture plays:

| Field | |
|---|---|
| `order` | `'rows from the top left'`: left to right along each row, then the next row down, counted from 0 (seen in the game on 2026-12-19) |
| `lasts` | `{ min, max }` in seconds: a plain effect plays its pictures once over each particle's life. That is `seconds`, and 0.7 to 1 times `seconds` for `many` |
| `perSecond` | Only for a sheet played at a set speed. Not given by `create` |

## Tested

`tools/probes/api-check.mjs` runs every call with the real REDbridge and the game's own files, and a stand-in for the game that only notes what it is given. Unit tests (`test/api.test.ts`) check the answers and refusals with no game. In the game: EDGEfactory's three effect blocks (Effect, Change effect, Play in the game) passed their whole hand test on this API, steps 1 to 5 by the owner on 2026-12-27 and 6 to 8 by EDGEweb's runs on 2026-12-28 and 29 (EDGEfactory's `docs/testing.md`, "Effects in the game").
