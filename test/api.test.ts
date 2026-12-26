// EDGEfx's API for other extensions (src/api.ts): what it answers and refuses without the game. What it makes of the
// game's own files, and play, are checked by tools/probes/api-check.mjs with the real REDbridge.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { makeApi } from '../src/api.ts';
import { readPng, writePng } from '../src/work/png.ts';
import { promptFor } from '../src/work/words.ts';

const noGame = makeApi({
  game: async () => { throw new Error('REDcode is not installed.'); },
  staging: os.tmpdir(), swap: async () => ({}), play: async () => ({}), stop: async () => false,
}, '0.0.0-test');

test('its version, its starts and the words for a sheet', () => {
  assert.equal(noGame.apiVersion, 1);
  assert.equal(noGame.version, '0.0.0-test');
  const starts = noGame.starts();
  assert.deepEqual(starts.filter((s) => s.takesPicture).map((s) => s.id), ['once', 'steady', 'many', 'rising']);
  assert.ok(starts.some((s) => s.id === 'fire' && !s.takesPicture));
  assert.equal(noGame.sheetPrompt('green smoke', 'sheet'), promptFor('sheet', 'green smoke'));
  assert.throws(() => noGame.sheetPrompt('x', 'big' as never), /'sheet' or 'one'/);
});

test('readySheet makes a PNG ready into the folder given, named with its grid, with no game', async () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-api-'));
  try {
    const side = 64, data = new Uint8Array(side * side * 4);
    for (let i = 0; i < side * side; i++) { const [x, y] = [i % side, Math.floor(i / side)]; const v = Math.max(0, 1 - Math.hypot((x % 8) / 8 - 0.5, (y % 8) / 8 - 0.5) * 3) * 255; data.set([v, v, v, 255], i * 4); }
    const came = path.join(T, 'smoke_8x8.png');
    fs.writeFileSync(came, writePng({ width: side, height: side, data }));
    const out = await noGame.readySheet(came, 'sheet', path.join(T, 'out'));
    assert.deepEqual([path.basename(out.file), out.columns, out.rows], ['smoke_8x8.png', 8, 8]);
    assert.equal(readPng(fs.readFileSync(out.file)).width, side);
    await assert.rejects(noGame.readySheet(path.join(T, 'none.png'), 'sheet', T), /There is no picture at/);
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});

test('create, change and play refuse in words, before anything is written', async () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-api-'));
  try {
    await assert.rejects(noGame.create({ name: 'a', start: 'nothing', into: T }), /There is no start nothing/);
    await assert.rejects(noGame.create({ name: 'a', start: 'fire', picture: { file: 'x.png', columns: 8, rows: 8 }, into: T }), /own pictures: a picture goes with a plain start/);
    await assert.rejects(noGame.create({ name: 'a', start: 'once', into: 'relative\\folder' }), /must be a full path/);
    await assert.rejects(noGame.create({ name: 'a', start: 'once', into: T }), /EDGEfx cannot read the game's files: REDcode is not installed\./);
    // A name with no letter from A to Z or digit is refused in words, not made "<name> 2" (EDGEfactory's reading).
    await assert.rejects(noGame.create({ name: '名前', start: 'once', into: T }), /at least one letter from A to Z or a digit/);
    await assert.rejects(noGame.change(path.join(T, 'a.effect'), [], T), /at least one change/);
    await assert.rejects(noGame.change(path.join(T, 'a.effect'), [{ what: 'size' }], T), /needs times/);
    await assert.rejects(noGame.change(path.join(T, 'a.effect'), [{ what: 'size', times: 2 }], T), /not an effect EDGEfx made/);
    await assert.rejects(noGame.play(path.join(T, 'a.effect')), /not an effect EDGEfx made/);
    assert.deepEqual(fs.readdirSync(T), []);
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});
