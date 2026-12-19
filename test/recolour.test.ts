// One colour for a group, and a copy at the game's own path (src/work/recolour.ts, src/particles/effect.ts). Made-up values.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { groupPage } from '../src/effects/colourHtml.ts';
import { nearestName } from '../src/effects/colours.ts';
import { cloneEffect } from '../src/particles/effect.ts';
import { inShort, recolouredCopy } from '../src/work/recolour.ts';

const effect = (light = true) => ({ Data: {
  RootChunk: { $type: 'worldEffect', events: [{ HandleId: '1', Data: { $type: 'effectTrackItemParticles', particleSystem: { DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: 'base\\fx\\shared.particle' } } } }, ...(light ? [{ HandleId: '2', Data: { $type: 'effectTrackItemPointLight', color: { $type: 'Color', Red: 250, Green: 20, Blue: 20, Alpha: 255 } } }] : [])] },
  EmbeddedFiles: [{ FileName: { $type: 'ResourcePath', $storage: 'string', $value: 'base\\fx\\shared.particle' }, Content: { HandleId: '3', Data: { $type: 'CParticleSystem', emitters: [] } } }],
} });

test("a copy at the game's own path keeps that path, and its particle systems go where no other effect has them", () => {
  const copy = cloneEffect(effect(), 'base\\fx\\My Fire\\red wall.effect');
  assert.equal(copy.Data.EmbeddedFiles[0].FileName.$value, 'edgefx\\own\\base_fx_my_fire_red_wall.particle');
  assert.equal(copy.Data.RootChunk.events[0].Data.particleSystem.DepotPath.$value, 'edgefx\\own\\base_fx_my_fire_red_wall.particle');
  assert.throws(() => cloneEffect(effect(), 'mine\\my fire.effect'), /path needs/); // one of the modder's own still needs a plain path
});

test('an effect is written in the new colour, and one with nothing to change is not written at all', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-group-'));
  const bridge = (light: boolean) => ({ toJson: async () => ({ json: JSON.stringify(effect(light)) }), fileToJson: async () => ({ json: null }), fromJson: async (out: string, s: { json: string }) => fs.writeFileSync(out, s.json) });
  const file = path.join(dir, 'base', 'fx', 'wall.effect');
  const did = await recolouredCopy(bridge(true), { path: 'base\\fx\\wall.effect' }, 'base\\fx\\wall.effect', file, [0, 0, 255]);
  assert.deepEqual(inShort(did), { ok: true, text: 'its light' });
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).Data.RootChunk.events[1].Data.color.Blue, 250);
  const dull = path.join(dir, 'base', 'fx', 'dull.effect');
  assert.equal(inShort(await recolouredCopy(bridge(false), { path: 'base\\fx\\dull.effect' }, 'base\\fx\\dull.effect', dull, [0, 0, 255])).ok, false);
  assert.deepEqual(fs.readdirSync(path.join(dir, 'base', 'fx')), ['wall.effect']);
});

test('the group page ticks what is on, says where they go, and its names are no HTML', () => {
  const rows = [{ key: 'a', name: '<b>a</b>', detail: 'base\\a.effect' }, { key: 'b', name: 'b', detail: 'x', off: true, result: { ok: false, text: 'no colour' } }];
  const html = groupPage(rows, '#286eff', false);
  assert.match(html, /asks where the new ones go/);
  assert.equal(html.match(/ checked/g)?.length, 1);
  assert.match(html, /class="count">1</);
  assert.match(html, /&lt;b&gt;a/);
  assert.match(groupPage(rows, '#286eff', true), /changed where it is/);
});

test('a colour is named by the nearest one, for the folder it suggests', () => {
  assert.deepEqual(([[20, 60, 200], [10, 120, 40], [250, 20, 60], [240, 240, 240], [10, 10, 10]] as [number, number, number][]).map(nearestName), ['blue', 'green', 'red', 'white', 'dark']);
});
