// Adds a part and a light to the game's own effects, moves them, and takes them and every other part away, in memory,
// and checks each step: every handle and buffer has its own number, nothing points at what is gone, the parts that were
// there say what they said, and the packed copies agree as they did. Some are also written and read back. Writes only to
// a temporary folder.
//
//   node tools/probes/parts-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect, 7]
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { filesEnding } from '../../src/effects/catalog.ts';
import { describeEffect } from '../../src/effects/describe.ts';
import { checkFile } from '../../src/particles/check.ts';
import { cloneEffect, particleSystems, print } from '../../src/particles/effect.ts';
import { addLight, addPart, removeEmitter, removeItem, setStart } from '../../src/particles/parts.ts';
import { alike, handles } from '../../src/particles/renderData.ts';

const [exe, game, nth = '7'] = process.argv.slice(2);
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
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-parts-'));

/** What is wrong with a file's numbering, or nothing. Handles are read in the file's order: each defined before it is pointed at. */
function sound(file) {
  const [ids, refs, buffers] = [[], [], []];
  let early = 0;
  const seen = new Set();
  const walk = (v) => { if (!v || typeof v !== 'object') return; if (v.HandleId !== undefined) { ids.push(String(v.HandleId)); seen.add(String(v.HandleId)); } if (v.HandleRefId !== undefined && String(v.HandleRefId) !== '-1') { refs.push(String(v.HandleRefId)); if (!seen.has(String(v.HandleRefId))) early++; } if (v.BufferId !== undefined) buffers.push(String(v.BufferId)); for (const x of Object.values(v)) walk(x); };
  walk(file);
  const have = new Set(ids);
  if (have.size !== ids.length) return 'a handle\'s number twice';
  if (!refs.every((x) => have.has(x))) return 'a handle that points at nothing';
  if (early) return 'a handle pointed at before it is defined';
  if (new Set(buffers).size !== buffers.length) return 'a buffer\'s number twice';
}
const said = (file, upTo) => JSON.stringify(describeEffect('x', file).systems.flatMap((s) => s.emitters).slice(0, upTo));
const verdicts = (file) => checkFile('x', file).emitters.map((e) => e.verdict);

const files = (await filesEnding({ search: (query, limit) => call('archive.search', { query, limit }) }, '.effect')).filter((_, i) => i % Number(nth) === 0);
const fire = await read('base\\fx\\_library\\fire\\lib_fire_medium.effect');
const sparks = await read('base\\fx\\_library\\sparks\\lib_sparks_impact_small_02.effect');
const count = { effects: 0, steps: 0, wrong: 0, written: 0, left: new Map() };
const wrong = (f, what) => { count.wrong++; if (count.wrong < 12) console.log('WRONG', f, what); };
const left = (why) => count.left.set(why, (count.left.get(why) ?? 0) + 1);
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < files.length) {
    const i = at++; const f = files[i];
    const json = await read(f);
    if (!json) { left('could not be read'); continue; }
    count.effects++;
    const g = `edgefx\\parts_${i}.effect`;
    const file = cloneEffect(json, g);
    const [was, agreed, were] = [said(file), verdicts(file), describeEffect('x', file)];
    const unsound = sound(file);
    const step = (what, run, also) => { try { run(); } catch (e) { left(`${what}: ${e.message}`.replace(/[\d.]+ s/, 'n s')); return false; } count.steps++; const bad = !unsound && sound(file); if (bad) { wrong(f, `${what}: ${bad}`); return false; } const no = also?.(); if (no) { wrong(f, `${what}: ${no}`); return false; } return true; };
    const kept = () => (said(file, agreed.length) !== was ? 'the parts that were there say something else' : JSON.stringify(verdicts(file).slice(0, agreed.length)) !== JSON.stringify(agreed) ? 'a packed copy that agreed does not' : undefined);
    const start = were.loops ? 0 : 0.5;
    const added = step('add a part', () => addPart(file, g, i % 2 ? fire : sparks, { system: 0, emitter: i % 7 }, { at: start, name: 'new' }), () => kept() ?? (describeEffect('x', file).systems.at(-1).emitters[0]?.name === 'new' ? undefined : 'the new part is not there'));
    const lit = step('add a light', () => addLight(file, i % 2 ? fire : sparks, [10, 20, 30]), kept);
    if (added) { const e = file.Data.RootChunk.events.findIndex((h) => handles(file)(h)?.particleSystem?.DepotPath?.$value?.endsWith(`_part${(json.Data.EmbeddedFiles ?? []).length + 1}.particle`)); step('move it', () => setStart(file, e, 0.1), () => (Math.abs(handles(file)(file.Data.RootChunk.events[e]).timeBegin - 0.1) < 1e-6 ? kept() : 'it did not move')); }
    if (count.written < 60 && added && i % 5 === 0) {
      count.written++;
      const out = path.join(dir, `${i}.effect`);
      await call('cr2w.fromJson', { json: print(file), outFile: out });
      const back = fs.existsSync(out) ? JSON.parse((await call('cr2w.fileToJson', { file: out })).json) : undefined;
      // The values, each within a float's precision; not the summary, whose rounded words a float can tip (0.9945 s is kept as 0.99449998).
      const plain = (x) => { const { summary, ...rest } = JSON.parse(JSON.stringify(describeEffect('x', x))); return rest; };
      if (!back) wrong(f, 'could not be written'); else if (!alike(plain(back), plain(file))) wrong(f, 'reads back different');
      fs.rmSync(out, { force: true });
    }
    if (lit) step('take the light away', () => removeItem(file, file.Data.RootChunk.events.length - 1), kept);
    if (added) step('take the part away', () => removeEmitter(file, agreed.length), () => (said(file) !== was ? 'it is not as it was' : undefined));
    // Then its own, one at a time from the front, until one is left.
    for (let k = agreed.length; k > 1; k--) if (!step('take its own away', () => removeEmitter(file, 0), () => (JSON.stringify(verdicts(file)) !== JSON.stringify(agreed.slice(agreed.length - k + 1)) ? 'the ones left do not agree as they did' : undefined))) break;
  }
}));
p.stdin.end();
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${count.effects} effects, ${count.steps} steps right, ${count.wrong} wrong, ${count.written} written and read back; not done:`);
for (const [k, v] of [...count.left].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`  ${v}  ${k}`);
process.exitCode = count.wrong ? 1 : 0;
