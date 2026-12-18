// Makes every change in plain terms (src/particles/change.ts) to a copy of the game's effects, saves each
// through REDbridge and reads it back, and counts how many emitters still agree with their packed copy.
// Writes only into the system's temp folder.
//
//   node tools/probes/change-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect, default 9]
//
// Needs Node 24 (it runs the TypeScript as it is).
import { spawn } from 'node:child_process';
import { filesEnding } from '../../src/effects/catalog.ts';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { changeFile } from '../../src/particles/change.ts';
import { checkFile } from '../../src/particles/check.ts';
import { cloneEffect, print } from '../../src/particles/effect.ts';

const [exe, game, nth = '9'] = process.argv.slice(2);
if (!exe || !game) { console.error('Usage: node tools/probes/change-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect]'); process.exit(2); }

const bridge = spawn(exe, ['--game', game], { stdio: ['pipe', 'pipe', 'ignore'] });
let buffer = Buffer.alloc(0);
let calls = 0;
const waiting = new Map();
bridge.stdout.on('data', (d) => {
  buffer = Buffer.concat([buffer, d]);
  for (;;) {
    const head = buffer.indexOf('\r\n\r\n');
    if (head < 0) return;
    const size = Number(/content-length:\s*(\d+)/i.exec(buffer.subarray(0, head).toString())[1]);
    if (buffer.length < head + 4 + size) return;
    const answer = JSON.parse(buffer.subarray(head + 4, head + 4 + size).toString());
    buffer = buffer.subarray(head + 4 + size);
    const w = waiting.get(answer.id);
    waiting.delete(answer.id);
    if (w) answer.error ? w.no(new Error(answer.error.message)) : w.ok(answer.result);
  }
});
const call = (method, params) => new Promise((ok, no) => {
  const id = ++calls;
  waiting.set(id, { ok, no });
  const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
  bridge.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
  bridge.stdin.write(body);
});

const reader = { search: (query, limit) => call('archive.search', { query, limit }) };
const files = (await filesEnding(reader, '.effect')).filter((_, i) => i % Number(nth) === 0);
const changes = [{ what: 'size', times: 2 }, { what: 'count', times: 3 }, { what: 'life', times: 1.5 }, { what: 'speed', times: 0.5 }, { what: 'colour', rgb: [40, 120, 255] }, { what: 'hue', shift: 0.55 }];
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-change-')), 'changed.effect');
const tally = { changed: 0, agree: 0, broke: 0, leftAsItWas: 0 };
const why = {};
for (const p of files) {
  const copy = cloneEffect(JSON.parse((await call('cr2w.toJson', { path: p })).json), 'edgefx\\changed.effect');
  const before = checkFile(p, copy).emitters.map((e) => e.verdict);
  const done = changeFile(copy, changes);
  await call('cr2w.fromJson', { outFile: out, json: print(copy) });
  checkFile(p, JSON.parse((await call('cr2w.fileToJson', { file: out })).json)).emitters.forEach((e, i) => {
    if (done[i].skipped) { tally.leftAsItWas++; const k = done[i].skipped.replace(/ in [^,]*,/, ',').replace(/\S+'s modules/, "an emitter's modules"); why[k] = (why[k] ?? 0) + 1; return; }
    if (done[i].did.length) tally.changed++;
    if (['same', 'rounding'].includes(e.verdict) || e.verdict === before[i]) tally.agree++;
    else { tally.broke++; console.log('BROKE', p, e.name, e.notes.join('; ')); }
  });
}
bridge.stdin.end();
fs.rmSync(path.dirname(out), { recursive: true, force: true });
console.log(`${files.length} effects`, tally);
console.log('Left as they were, and why:', why);
