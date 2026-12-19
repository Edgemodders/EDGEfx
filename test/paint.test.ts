// Colours from the base material, and an effect's light (src/particles/paint.ts, change.ts). Every value here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeFile } from '../src/particles/change.ts';
import { basesIn, paints, readMaterials, relight, repaint } from '../src/particles/paint.ts';

const rgb = (Red: number, Green: number, Blue: number) => ({ $type: 'Color', Red, Green, Blue, Alpha: 255 });
const instance = (base: string, values: object[] = []) => ({ $type: 'CMaterialInstance', baseMaterial: { DepotPath: { $value: base } }, values });
const template = (colours: Record<string, object>) => ({ Data: { RootChunk: { $type: 'CMaterialTemplate', parameters: [Object.entries(colours).map(([name, color]) => ({ Data: { $type: 'CMaterialParameterColor', parameterName: { $value: name }, color } }))] } } });

test('a colour only the base material names is found through its instances, down to the template, each read once', async () => {
  const files: Record<string, object> = {
    'made\\wall.mt': template({ Color: rgb(250, 90, 130), ColorBlue: rgb(90, 110, 200) }),
    'made\\wall.mi': { Data: { RootChunk: instance('Made\\Wall.mt', [{ $type: 'Color', ColorBlue: rgb(1, 2, 250) }]) } },
  };
  const asked: string[] = [];
  const bridge = { toJson: async (p: string) => { asked.push(p); return { json: files[p] ? JSON.stringify(files[p]) : null }; } };
  const file = { Data: { a: instance('made\\Wall.mi'), b: [{ Data: instance('made\\wall.mi') }], c: instance('made\\gone.mt') } };
  assert.deepEqual([...basesIn(file.Data)].sort(), ['made\\gone.mt', 'made\\wall.mi']);
  const materials = await readMaterials(bridge, file);
  await readMaterials(bridge, file);
  assert.deepEqual(asked.sort(), ['made\\gone.mt', 'made\\wall.mi', 'made\\wall.mt']);
  const found = paints(instance('made\\wall.mi'), materials);
  assert.deepEqual(found.map((p) => [p.name, p.colour.Blue, p.own]), [['Color', 130, false], ['ColorBlue', 250, false]]);
});

test('the main colour becomes the picked one, a second turns as far, and black and white stay', () => {
  const own = instance('x.mt', [{ Color: rgb(255, 0, 0) }, { ColorBlue: rgb(0, 0, 200) }, { Off: rgb(0, 0, 0) }, { Tint: rgb(255, 255, 255) }]);
  const to = Object.fromEntries(repaint(paints(own), [0, 255, 0], false).map((p) => [p.name, [p.colour.Red, p.colour.Green, p.colour.Blue]]));
  assert.deepEqual(to, { Color: [0, 255, 0], ColorBlue: [200, 0, 0] }); // red to green is a third round, and so is blue to red
  // White that only the base names: the picture gives the colour, so it is changed only when asked for alone.
  const materials = new Map([['x.mt', { Color: rgb(255, 255, 255) }]]);
  assert.deepEqual(repaint(paints(instance('x.mt'), materials), [0, 255, 0], false), []);
  assert.equal(repaint(paints(instance('x.mt'), materials), [0, 255, 0], true).length, 1);
});

test('the light takes the colour with the whole effect, as bright as it was, and not with one emitter', () => {
  const effect = () => ({ Data: { RootChunk: { $type: 'worldEffect', events: [{ HandleId: '1', Data: { $type: 'effectTrackItemPointLight', color: rgb(200, 100, 20) } }, { HandleId: '2', Data: { $type: 'effectTrackItemLoopMarker' } }] }, EmbeddedFiles: [
    { FileName: 'a.particle', Content: { HandleId: '3', Data: { $type: 'CParticleSystem', emitters: [] } } }] } });
  const f = effect();
  assert.deepEqual(changeFile(f, [{ what: 'colour', rgb: [0, 255, 0] }]), [{ emitter: 'its light', light: true, did: ['colour #00c800'] }]);
  assert.deepEqual(f.Data.RootChunk.events[0].Data.color, rgb(0, 200, 0));
  assert.deepEqual(changeFile(effect(), [{ what: 'size', times: 2 }]), []);
  assert.equal(changeFile(effect(), [{ what: 'colour', rgb: [0, 255, 0] }], 'light').length, 1);
  assert.deepEqual(relight(rgb(0, 0, 0), [0, 255, 0]), rgb(0, 0, 0)); // a light that is off stays off
});
