// The Parts probe's steps on one effect, written and read back, with what differs printed. For a WRONG line of
// parts-check.mjs. Writes only to a temporary folder.
//
//   node tools/probes/parts-one.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" <game path of the effect> <its number in parts-check>
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describeEffect } from '../../src/effects/describe.ts';
import { cloneEffect, print } from '../../src/particles/effect.ts';
import { addLight, addPart, setStart } from '../../src/particles/parts.ts';
import { handles } from '../../src/particles/renderData.ts';

const [exe, game, effect, number] = process.argv.slice(2);
const i = Number(number);
const p = spawn(exe, ['--game', game], { stdio: ['pipe', 'pipe', 'ignore'] });
let buf = Buffer.alloc(0); let n = 0; const waiting = new Map();
p.stdout.on('data', (d) => {
  buf = Buffer.concat([buf, d]);
  for (;;) {
    const h = buf.indexOf('\r\n\r\n'); if (h < 0) return;
    const len = +/content-length:\s*(\d+)/i.exec(buf.subarray(0, h).toString())[1]; if (buf.length < h + 4 + len) return;
    const m = JSON.parse(buf.subarray(h + 4, h + 4 + len).toString()); buf = buf.subarray(h + 4 + len);
    waiting.get(m.id)?.(m.result ?? { error: m.error }); waiting.delete(m.id);
  }
});
const call = (method, params) => new Promise((ok) => { waiting.set(++n, ok); const b = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id: n, method, params })); p.stdin.write(`Content-Length: ${b.length}\r\n\r\n`); p.stdin.write(b); });
const read = async (x) => JSON.parse((await call('cr2w.toJson', { path: x }))?.json ?? 'null');

if (!Number.isFinite(i)) {
  const { filesEnding } = await import('../../src/effects/catalog.ts');
  const files = (await filesEnding({ search: (query, limit) => call('archive.search', { query, limit }) }, '.effect')).filter((_, k) => k % 7 === 0);
  console.log('its number in parts-check:', files.indexOf(effect));
  p.stdin.end();
  process.exit(0);
}
const json = await read(effect);
const fire = await read('base\\fx\\_library\\fire\\lib_fire_medium.effect');
const sparks = await read('base\\fx\\_library\\sparks\\lib_sparks_impact_small_02.effect');
const g = `edgefx\\parts_${i}.effect`;
const file = cloneEffect(json, g);
const were = describeEffect('x', file);
console.log('length', file.Data.RootChunk.length, 'loops', were.loops, 'loop', JSON.stringify(file.Data.RootChunk.effectLoops));
addPart(file, g, i % 2 ? fire : sparks, { system: 0, emitter: i % 7 }, { at: were.loops ? 0 : 0.5, name: 'new' });
console.log('after add: length', file.Data.RootChunk.length);
try { addLight(file, i % 2 ? fire : sparks, [10, 20, 30]); } catch (e) { console.log('light:', e.message); }
console.log('after light: length', file.Data.RootChunk.length);
const e = file.Data.RootChunk.events.findIndex((h) => handles(file)(h)?.particleSystem?.DepotPath?.$value?.endsWith(`_part${(json.Data.EmbeddedFiles ?? []).length + 1}.particle`));
try { setStart(file, e, 0.1); } catch (err) { console.log('move:', err.message); }
console.log('after move: length', file.Data.RootChunk.length);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-one-'));
const out = path.join(dir, 'one.effect');
await call('cr2w.fromJson', { json: print(file), outFile: out });
const back = JSON.parse((await call('cr2w.fileToJson', { file: out })).json);
const [a, b] = [JSON.parse(JSON.stringify(describeEffect('x', file))), JSON.parse(JSON.stringify(describeEffect('x', back)))];
const diff = (x, y, at = '') => {
  if (typeof x !== typeof y || (typeof x !== 'object' && x !== y)) { console.log('DIFF', at, JSON.stringify(x)?.slice(0, 120), '|', JSON.stringify(y)?.slice(0, 120)); return; }
  if (x && typeof x === 'object') for (const k of new Set([...Object.keys(x), ...Object.keys(y ?? {})])) diff(x[k], y?.[k], `${at}.${k}`);
};
diff(a, b);
fs.rmSync(dir, { recursive: true, force: true });
p.stdin.end();
