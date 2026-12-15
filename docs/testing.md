---
title: Tests
---

# EDGEfx: tests

No part of the tool is built yet. The two probes in [the design](design.md) come first.

| Test | Where | Result |
|---|---|---|
| [P-F, files: written back with nothing lost](#p-f-files-written-back-with-nothing-lost) | Files only | Pass, 2026-12-15 |
| P-F, play: a changed effect plays changed | In the game | Not run |
| P-P: a changed effect plays after a swap, with no restart | In the game | Not run |

This page also holds the hand tests, as in the other Edgemodders repos: one section per test with its build, a "Before:" line and numbered steps (Do / Should see). A step whose result is a look is marked **Look:** with one yes or no question naming what to look at.

## P-F, files: written back with nothing lost

Run by a script on 2026-12-15, with REDbridge 0.23.0 and game 2.51. No file was played in the game.

| | |
|---|---|
| Files | All 91 `.effect` and `.particle` files under `base\fx\_library\` |
| Steps | Each file to JSON, the JSON back to a game file, that file to JSON again, and the two JSONs compared |
| Values | The same in all 91 |
| Bytes | The same in 4. The other 87 came out a different size, with the same values |
| Failed | None |
