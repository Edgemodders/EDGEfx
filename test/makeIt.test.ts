// The part the Create view, the Picture page and the MCP server share (src/work/makeIt.ts). What it makes of the game's
// own files is checked by tools/probes/create-check.mjs and the smoke tests; here is what it refuses, and when.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { createOnDesk, gamePathOf } from '../src/work/makeIt.ts';

test("a file's game path is the one under source/archive, on the Desk, in a project or in the Library", () => {
  assert.equal(gamePathOf('C:\\Desk\\From words\\smoke.effect.asset\\source\\archive\\edgefx\\from_words\\Smoke.effect'), 'edgefx\\from_words\\smoke.effect');
  assert.equal(gamePathOf('D:/source/archive/mods/Mine/source/archive/mine/fx/a.effect'), 'mine\\fx\\a.effect');
  assert.equal(gamePathOf('C:\\somewhere\\a.effect'), undefined);
});

test('nothing is drawn, and so paid for, when the effect cannot be made', async () => {
  const desk = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-make-'));
  process.env.EDGEFX_DESK = desk;
  try {
    let drawn = 0;
    const draw = async () => { drawn++; return { file: 'x.png', columns: 8, rows: 8 }; };
    const none = async () => ({ json: null });
    const bridge = { toJson: none, fileToJson: none, fromJson: async () => undefined };
    const make = (w: object) => createOnDesk(bridge, { start: 'once', metres: 1, seconds: 1, draw, ...w }, desk);
    await assert.rejects(make({ start: 'nothing' }), /There is no start nothing/);
    await assert.rejects(make({ start: 'fire' }), /own pictures/);
    await assert.rejects(make({ name: '***' }), /needs at least one letter/);
    await assert.rejects(make({ seconds: 0 }), /0\.1 to 60 seconds/);
    await assert.rejects(make({ metres: 90 }), /0\.01 to 50 metres/);
    await assert.rejects(make({}));
    assert.equal(drawn, 0);
    assert.deepEqual(fs.readdirSync(desk), []);
  } finally { delete process.env.EDGEFX_DESK; fs.rmSync(desk, { recursive: true, force: true }); }
});
