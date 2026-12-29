// Changes in plain terms (src/particles/change.ts, src/work/changeIt.ts). Every value here is made up.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { changeFile } from '../src/particles/change.ts';
import { checkFile } from '../src/particles/check.ts';
import { packModules } from '../src/particles/packed.ts';
import { applyChanges, colour, said } from '../src/work/changeIt.ts';
import { type Rgb, hueOf, ofHue, shownHue, turnFor, turnTo } from '../src/particles/heat.ts';

const fixed = (value: number) => ({ $type: 'CEvaluatorFloatConst', value });
const range = (min: number, max: number) => ({ $type: 'CEvaluatorFloatRandomUniform', min, max });
const vector = (X: number, Y: number, Z: number) => ({ $type: 'CEvaluatorVectorConst', freeAxes: 'FVA_Three', value: { $type: 'Vector4', X, Y, Z, W: 0 } });
const on = (type: string, rest: object) => ({ $type: `CParticle${type}`, isEnabled: 1, ...rest });

/** An emitter whose two sides agree, with a material of `base`. */
function emitter(name: string, base: string, values: object[]) {
  const modules = [on('InitializerLifeTime', { lifeTime: range(1, 2) }), on('InitializerSize', { scale: 0.1, size: { $type: 'CEvaluatorVectorConst', freeAxes: 'FVA_One', value: { $type: 'Vector4', X: 1, Y: 1, Z: 1, W: 0 } } }), on('InitializerVelocity', { scale: 2, worldSpace: 0, velocity: vector(0, 0, 1) })];
  const p = packModules({ vertexDrawerType: 0, modules });
  const own = { maxParticles: 10, emitterLoops: 0, initialParticleCount: 0, windInfluence: 0, keepSimulationLocal: 0, killOnCollision: 0, useSubFrameEmission: 0, backLightingFactor: 0.5, diffuseWrapFactor: 0.65, lightingMipBias: 0, internalPriority: 0, maskAboveWater: 0, maskInsideCar: 0, maskInsideInterior: 0, maskUnderWater: 0 };
  const lod = { isEnabled: 1, lodSwitchDistance: 100, sortingMode: 'PSM_None', burstList: [], emitterDelaySettings: { emitterDelay: 0 }, emitterDurationSettings: { emitterDuration: 1 }, birthRate: { HandleId: `${name}r`, Data: fixed(5) } };
  const info = { ...own, vertexDrawerType: 0, initializerSetMask: String(p.initializerSetMask), modifierSetMask: String(p.modifierSetMask), lods: [{ ...JSON.parse(JSON.stringify(lod)), birthRate: [5, 5] }] };
  const blob = { header: { version: 12, emitterInfo: info }, updaterData: { animFrameInit: [], turbulenceNoiseInterval: 0, turbulenceDuration: 0, modifOffset: p.modifOffset, data: { Bytes: p.data.toString('base64') } } };
  return { HandleId: name, Data: { ...own, editorName: name, modules, lods: [lod], localMaterialInstance: { baseMaterial: { DepotPath: { $value: base } }, values }, renderResourceBlob: blob } };
}
const system = () => ({ Data: { RootChunk: { $type: 'CParticleSystem', emitters: [
  emitter('fire', 'base\\fx\\shaders\\blackbodyradiation.mt', [{ $type: 'Float', Temperature: 30 }]),
  emitter('glow', 'engine\\materials\\particles_generic.remt', [{ $type: 'Color', Color: { $type: 'Color', Red: 255, Green: 0, Blue: 0, Alpha: 200 } }]),
] } } });
const emitters = (f: any) => f.Data.RootChunk.emitters.map((h: any) => h.Data);

test('bigger, more, longer and faster go into both sides, and the copy still agrees with itself', () => {
  const f = system();
  const r = changeFile(f, [{ what: 'size', times: 2 }, { what: 'count', times: 3 }, { what: 'life', times: 1.5 }, { what: 'speed', times: 0.5 }]);
  assert.deepEqual(r[0], { emitter: 'fire', did: ['size times 2', '3 times as many', 'lives 1.5 times as long', 'speed times 0.5'] });
  const [fire] = emitters(f);
  assert.deepEqual([fire.modules[1].scale, fire.maxParticles, fire.modules[0].lifeTime.min, fire.modules[0].lifeTime.max, fire.modules[2].scale], [0.2, 30, 1.5, 3, 1]);
  assert.deepEqual(fire.renderResourceBlob.header.emitterInfo.lods[0].birthRate, [15, 15]);
  assert.ok(checkFile('x.particle', f).emitters.every((e) => e.verdict === 'same' || e.verdict === 'rounding'));
});

test('colour goes to a material with a colour of its own, hue to one whose colour comes from a temperature', () => {
  const f = system();
  const r = changeFile(f, [{ what: 'hue', shift: 1.25 }]);
  assert.deepEqual(r.map((x) => x.did), [['hue shifted by 0.25'], []]);
  assert.deepEqual(changeFile(f, [{ what: 'colour', rgb: [40, 110, 255] }], 1)[1].did, ['colour #286eff']);
  const [fire, glow] = emitters(f);
  assert.deepEqual(fire.localMaterialInstance.values.at(-1), { $type: 'Float', HueShift: 0.25 });
  assert.deepEqual(glow.localMaterialInstance.values[0].Color, { $type: 'Color', Red: 40, Green: 110, Blue: 255, Alpha: 200 }); // its alpha kept
});

test('one emitter alone; one that cannot be changed is put back and says why', () => {
  const f = system();
  assert.deepEqual(changeFile(f, [{ what: 'size', times: 2 }], 1).map((x) => x.did.length), [0, 1]);
  const g = system();
  emitters(g)[0].maxParticles = 99; // its two sides disagree before the change
  const r = changeFile(g, [{ what: 'count', times: 2 }]);
  assert.match(r[0].skipped ?? '', /does not agree with itself/);
  assert.equal(emitters(g)[0].maxParticles, 99);
  assert.throws(() => changeFile(system(), [{ what: 'size', times: 2 }], 5), /no emitter 6/);
  assert.throws(() => changeFile(system(), [{ what: 'size', times: 0 }]), /above 0/);
  assert.match(said(r), /^1 of 2 emitters changed: 2 times as many\. fire was left as it is: /);
});

test('a change is saved in place through a temporary file, raises the item version, and never touches the game', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-change-'));
  const item = path.join(dir, 'blue.effect.asset');
  const file = path.join(item, 'source', 'archive', 'edgefx', 'blue.particle');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, 'old');
  fs.writeFileSync(path.join(item, 'asset.json'), JSON.stringify({ kind: 'effect', id: 'a', main: 'edgefx\\blue.particle', version: 1 }));
  const bridge = { fileToJson: async () => ({ json: JSON.stringify(system()) }), fromJson: async (out: string, s: { json: string }) => fs.writeFileSync(out, s.json) };
  const r = await applyChanges(bridge, file, [{ what: 'size', times: 2 }]);
  assert.equal(r.saved, true);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).Data.RootChunk.emitters[0].Data.modules[1].scale, 0.2);
  assert.equal(JSON.parse(fs.readFileSync(path.join(item, 'asset.json'), 'utf8')).version, 2);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['blue.particle']);
  assert.equal((await applyChanges(bridge, file, [{ what: 'hue', shift: 0.5 }], 1)).saved, false); // nothing fits: nothing written
  await assert.rejects(applyChanges(bridge, path.join(dir, 'game', 'x.effect'), [{ what: 'size', times: 2 }], undefined, path.join(dir, 'game')), /game's folder/);
  await assert.rejects(applyChanges(bridge, path.join(dir, 'x.mesh'), [{ what: 'size', times: 2 }]), /Only an \.effect or \.particle/);
});

test('colours by name or as #rrggbb', () => {
  assert.deepEqual(colour('Blue'), [40, 110, 255]);
  assert.deepEqual(colour('#3080ff'), [48, 128, 255]);
  assert.throws(() => colour('teal-ish'), /Not a colour/);
});

test('a colour picked for a material whose colour comes from heat turns it there, the way the game turns its own', () => {
  const f = system();
  const r = changeFile(f, [{ what: 'colour', rgb: [40, 230, 80] }]);
  assert.deepEqual(r.map((x) => x.did), [['turned to about #28e650'], ['colour #28e650']]);
  const turn = emitters(f)[0].localMaterialInstance.values.at(-1).HueShift;
  assert.ok(turn > 0.25 && turn < 0.36, `green ${turn}`); // green: near 0.30, where it played green (a guess between)
  // To red it goes back a little, into the game's own red fires' 0.95 to 0.97 (0.07 gave 0.937: pink in the game).
  const fire = 'base\\fx\\_materials\\blackbodyradiation.mt';
  const red = turnFor(fire, [255, 40, 30]);
  assert.ok(red >= 0.95 && red <= 0.97, `red ${red}`);
  // Blue between 0.62 (blue, middle hue 208) and 0.63, before the violet of 0.66 (EDGEweb's look in the game, 2026-12-29).
  const blue = turnFor(fire, [40, 110, 255]);
  assert.ok(blue >= 0.62 && blue <= 0.63, `blue ${blue}`);
  // Each measured turn shows its own hue again, and back: the page's swatch and the turn agree.
  for (const [t, h] of [[0.58, 192], [0.6, 199], [0.61, 203], [0.62, 208], [0.63, 229], [0.64, 268], [0.66, 286], [0.7, 305]]) {
    assert.ok(Math.abs(shownHue(fire, t) * 360 - h) < 0.5, `${t} shows ${h}`);
    assert.ok(Math.abs(turnFor(fire, ofHue(h / 360)) - t) < 0.006, `${h} turns ${t}`);
  }
  assert.equal(turnTo(0.65, [255, 40, 30]), turnFor('base\\fx\\_materials\\lightning_plasma.mt', [255, 40, 30]), 'lightning turns evenly, as before');
  assert.match(changeFile(system(), [{ what: 'colour', rgb: [255, 255, 255] }], 0)[0].skipped ?? '', /not to white/);
  for (const c of [[255, 40, 30], [20, 220, 255], [150, 60, 255]] as Rgb[]) assert.ok(Math.abs(hueOf(ofHue(hueOf(c).hue)).hue - hueOf(c).hue) < 0.01);
});
