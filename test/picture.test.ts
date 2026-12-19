// Picture sheets: the material's and the module's side (src/particles/sheet.ts), a modder's own picture and the textures
// an effect takes along (src/work/png.ts, ownPicture.ts), and the list of the game's sheets. Every value is made up.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { test } from 'node:test';
import { gatherSheets } from '../src/effects/catalog.ts';
import { picturePage } from '../src/effects/pictureHtml.ts';
import { playOf, setSheet, sheetOf } from '../src/particles/sheet.ts';
import { copyEffect } from '../src/work/copy.ts';
import { carryTextures, forRole, newPicturePath, ownTextures, picturesBeside, rootOf, writeTexture } from '../src/work/ownPicture.ts';
import { readPng, resize, textureSide, writePng } from '../src/work/png.ts';

const resolve = (x: any) => x;
const tex = (p: string) => ({ DepotPath: { $type: 'ResourcePath', $storage: 'string', $value: p }, Flags: 'Default' });
const emitter = (values: object[], animation = true): any => ({ localMaterialInstance: { values }, modules: animation ? [{ $type: 'CParticleModificatorTextureAnimation', isEnabled: 1, animationMode: 'TAM_Speed', animationSpeed: { $type: 'CEvaluatorFloatConst', value: 24 }, initialFrame: { $type: 'CEvaluatorFloatConst', value: 0 } }] : [] });

test('a sheet is found by its role, with either spelling of its grid, and another takes its place with its switches', () => {
  const e = emitter([{ AlphaMask2: tex('x\\noise.xbm') }, { FireScatterAlpha: tex('game\\fire.xbm') }, { subUVWidth: 6 }, { subUVHeight: -6 }, { NoAlphaOnTexture: 1 }]);
  assert.deepEqual(sheetOf(e.localMaterialInstance, resolve), { role: 'FireScatterAlpha', path: 'game\\fire.xbm', columns: 6, rows: 6, noAlpha: 1 });
  assert.deepEqual(playOf(e, resolve), { how: 'speed', aSecond: 24 });
  assert.deepEqual(setSheet(e, resolve, { path: 'game\\smoke.xbm', columns: 8, rows: 8, noAlpha: 0 }, { how: 'life', pictures: 64 }), ['picture smoke.xbm, 8 by 8', 'all of them over its life']);
  assert.deepEqual(sheetOf(e.localMaterialInstance, resolve), { role: 'FireScatterAlpha', path: 'game\\smoke.xbm', columns: 8, rows: 8, noAlpha: 0 });
  assert.deepEqual(playOf(e, resolve), { how: 'life', pictures: 64 });
  assert.equal(setSheet(e, resolve, { path: 'a.xbm', columns: 2, rows: 2 }, { how: 'one' })[1], 'one of them at random');
  assert.deepEqual([playOf(e, resolve), e.modules[0].initialFrame.max], [{ how: 'one' }, 4]);

  const plain = emitter([{ Diffuse: tex('game\\puff.xbm') }], false);
  setSheet(plain, resolve, { path: 'b.xbm', columns: 4, rows: 2, noAlpha: 1 });
  assert.deepEqual(plain.localMaterialInstance.values.slice(1), [{ $type: 'Float', SubUVWidth: 4 }, { $type: 'Float', SubUVHeight: 2 }]); // no switch this material does not have
  assert.throws(() => setSheet(plain, resolve, { path: 'b.xbm', columns: 4, rows: 2 }, { how: 'one' }), /cannot add that yet/);
  assert.throws(() => setSheet(emitter([]), resolve, { path: 'b.xbm', columns: 1, rows: 1 }), /draws no picture/);
  assert.throws(() => setSheet(plain, resolve, { path: 'b.xbm', columns: 0, rows: 1 }), /from 1 to 64/);
});

test('the list of sheets: one line each, as most of its emitters have it, the most used first', () => {
  const s = (p: string, columns: number, kind = 'Fire') => ({ sheet: { role: 'FireScatterAlpha', path: p, columns, rows: 1 }, kind });
  const list = gatherSheets([s('a.xbm', 2), s('A.xbm', 4, 'Sparks'), s('a.xbm', 4, 'Sparks'), s('b.xbm', 1)]);
  assert.deepEqual(list.map((x) => [x.path.toLowerCase(), x.columns, x.uses, x.kind]), [['a.xbm', 4, 3, 'Sparks'], ['b.xbm', 1, 1, 'Fire']]);
});

test('a PNG is read in each of its kinds and filters, written and read back, and resized', () => {
  const p = { width: 3, height: 2, data: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 10, 20, 30, 255, 40, 50, 60, 255, 70, 80, 90, 255]) };
  assert.deepEqual(readPng(writePng(p)), p);
  // Each filter, by hand, on a grey picture of 4 by 5: every line the same once undone.
  const line = [10, 20, 40, 80];
  const up = [0, 0, 0, 0];
  const rows = [0, 1, 2, 3, 4].map((f, y) => {
    const above = y ? line : up;
    return [f, ...line.map((v, x) => { const a = x ? line[x - 1] : 0, b = above[x], c = x ? above[x - 1] : 0; const q = a + b - c; const [pa, pb, pc] = [Math.abs(q - a), Math.abs(q - b), Math.abs(q - c)]; const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; return (v - [0, a, b, (a + b) >> 1, paeth][f] + 256) % 256; })];
  });
  const chunk = (type: string, body: Buffer) => { const b = Buffer.alloc(12 + body.length); b.writeUInt32BE(body.length, 0); b.write(type, 4, 'latin1'); body.copy(b, 8); return b; };
  const head = Buffer.from([0, 0, 0, 4, 0, 0, 0, 5, 8, 0, 0, 0, 0]);
  const grey = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.from(rows.flat()))), chunk('IEND', Buffer.alloc(0))]);
  const read = readPng(grey);
  for (let y = 0; y < 5; y++) assert.deepEqual([0, 1, 2, 3].map((x) => read.data[(y * 4 + x) * 4]), line, `filter ${y}`);
  assert.throws(() => readPng(Buffer.from('not a picture, but long enough to look at all the same')), /not a PNG/);
  const flat = { width: 6, height: 6, data: new Uint8Array(6 * 6 * 4).fill(200) };
  for (const size of [2, 6, 16]) assert.ok(resize(flat, size, size).data.every((v) => v === 200));
  assert.deepEqual([1, 100, 1000, 1500, 9000].map(textureSide), [32, 128, 1024, 2048, 4096]);
});

test('for a material that reads brightness, a picture is turned into it: dark is clear when nothing in it is', () => {
  const p = { width: 2, height: 1, data: Uint8Array.from([255, 255, 255, 255, 0, 0, 0, 255]) };
  assert.deepEqual([...forRole(p, 'FireScatterAlpha').data], [255, 255, 255, 255, 0, 0, 0, 0]);
  const cut = { width: 2, height: 1, data: Uint8Array.from([255, 0, 0, 255, 0, 0, 0, 0]) };
  assert.deepEqual([...forRole(cut, 'FireScatterAlpha').data], [54, 54, 54, 255, 0, 0, 0, 0]);
  assert.equal(forRole(p, 'Diffuse'), p);
});

test("an effect's own pictures go with it, under its new name, and leave with it", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-picture-'));
  const at = (root: string, p: string) => path.join(dir, root, ...p.split('\\'));
  const effect = (p: string) => ({ Data: { RootChunk: { $type: 'worldEffect', events: [] }, EmbeddedFiles: [], a: tex(p), b: tex('base\\game.xbm') } });
  const bridge = { toJson: async () => ({ json: null }), fileToJson: async (f: string) => ({ json: fs.readFileSync(f, 'utf8') }), fromJson: async (out: string, s: { json: string }) => fs.writeFileSync(out, s.json) };
  fs.mkdirSync(path.dirname(at('desk', 'edgefx\\a.effect')), { recursive: true });
  fs.writeFileSync(at('desk', 'edgefx\\a.effect'), JSON.stringify(effect('edgefx\\a_picture.xbm')));
  fs.writeFileSync(at('desk', 'edgefx\\a_picture.xbm'), 'mine');
  assert.equal(rootOf(at('desk', 'edgefx\\a.effect'), 'EDGEFX\\a.effect'), path.join(dir, 'desk'));
  assert.deepEqual(ownTextures(effect('edgefx\\a_picture.xbm'), path.join(dir, 'desk')), ['edgefx\\a_picture.xbm']);
  const go = async (to: string, p: string) => { fs.mkdirSync(path.dirname(at(to, p)), { recursive: true }); await copyEffect(bridge, { path: 'edgefx\\a.effect', file: at('desk', 'edgefx\\a.effect') }, p, at(to, p)); return JSON.parse(fs.readFileSync(at(to, p), 'utf8')).Data; };
  const mod = await go('mod', 'my_mod\\fx\\a.effect');
  assert.deepEqual([mod.a.DepotPath.$value, mod.b.DepotPath.$value, fs.readFileSync(at('mod', 'my_mod\\fx\\a_picture.xbm'), 'utf8')], ['my_mod\\fx\\a_picture.xbm', 'base\\game.xbm', 'mine']);
  const own = await go('mod', 'base\\fx\\fire.effect'); // in place of the game's: never among the game's own names
  assert.equal(own.a.DepotPath.$value, 'edgefx\\own\\base_fx_fire_picture.xbm');
  await go('same', 'edgefx\\a.effect');
  assert.ok(fs.existsSync(at('same', 'edgefx\\a_picture.xbm')));
  fs.writeFileSync(at('mod', 'my_mod\\fx\\a2_picture.xbm'), 'another');
  assert.deepEqual(picturesBeside(at('mod', 'my_mod\\fx\\a.effect')).map((f) => path.basename(f)), ['a_picture.xbm']);
  assert.equal(newPicturePath(effect('edgefx\\a_picture.xbm'), 'edgefx\\a.effect', path.join(dir, 'desk'), 'edgefx\\a_picture.xbm'), 'edgefx\\a_picture.xbm'); // its own one again
  assert.equal(newPicturePath(effect('edgefx\\a_picture.xbm'), 'edgefx\\a.effect', path.join(dir, 'desk'), 'base\\game.xbm'), 'edgefx\\a_picture2.xbm');
  carryTextures(effect('base\\game.xbm'), undefined, 'x.effect', dir); // none of its own: nothing to do
});

test('a texture is made of a picture at a size the game uses, through REDbridge', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-texture-'));
  const p = { width: 100, height: 60, data: new Uint8Array(100 * 60 * 4).fill(128) };
  let got: any;
  const bridge = { importFile: async (png: string, raw: string, archive: string, _k?: boolean, _t?: string, setup?: string) => { got = { ...readPng(fs.readFileSync(png)), rel: path.relative(raw, png), setup }; const out = path.join(archive, 'edgefx', 'a_picture.xbm'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, 'xbm'); return { ok: true }; } };
  await writeTexture(bridge, p, 'Diffuse', path.join(dir, 'root'), 'edgefx\\a_picture.xbm', path.join(dir, 'staging'));
  assert.deepEqual([got.width, got.height, got.rel, got.setup], [128, 64, path.join('edgefx', 'a_picture.png'), 'color']);
  assert.equal(fs.readFileSync(path.join(dir, 'root', 'edgefx', 'a_picture.xbm'), 'utf8'), 'xbm');
  await assert.rejects(writeTexture({}, p, 'Diffuse', dir, 'a.xbm', dir), /newer REDcode/);
});

test('the picture page: what it draws now, the sheets that fit, and no HTML from names', () => {
  const e: any = { name: '<b>core</b>', picture: { role: 'FireScatterAlpha', path: 'x\\fire_4x4.xbm', columns: 4, rows: 4 }, play: { how: 'life', pictures: 10 } };
  const html = picturePage('My Fire', e, [{ role: 'FireScatterAlpha', path: 'game\\smoke_8x8.xbm', columns: 8, rows: 8, uses: 1, kind: 'Smoke and steam' }]);
  assert.match(html, /&lt;b&gt;core/);
  assert.match(html, /value="life" selected/);
  assert.match(html, /name="number"[^>]*value="10"/);
  assert.match(html, /8 by 8 · one emitter/);
  assert.match(html, /takes its colour from heat/);
  assert.doesNotMatch(html, /<b>core|style=/);
  assert.match(picturePage('x', { ...e, play: undefined, picture: { ...e.picture, role: 'Diffuse' } }, []), /cannot add that yet[\s\S]*No other sheet/);
});
