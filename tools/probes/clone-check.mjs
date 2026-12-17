// Clones the game's effects as Clone to the Desk does, reads each copy back, and compares it with the
// game's own: every value has to be the same, but for the names the copy gives its particle systems.
// Two effects are known to differ, in nothing that plays: two of their emitters share one drawer object,
// and REDbridge writes it twice, with the same values, as it does when the effect is not changed at all.
// The copies go in a folder in the system's temp folder, which is removed at the end.
//
//   node tools/probes/clone-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect, default 1]
//
// Needs Node 24 (it runs the TypeScript as it is).
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { filesEnding } from '../../src/effects/catalog.ts';
import { cloneEffect, print } from '../../src/particles/effect.ts';
import { copyEffect } from '../../src/work/copy.ts';

const [exe, game, nth = '1'] = process.argv.slice(2);
if (!exe || !game) { console.error('Usage: node tools/probes/clone-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect]'); process.exit(2); }

const bridge = spawn(exe, ['--game', game], { stdio: ['pipe', 'pipe', 'ignore'] });
let buffer = Buffer.alloc(0);
let calls = 0;
const waiting = new Map();
bridge.on('exit', (code) => { for (const w of waiting.values()) w.no(new Error(`REDbridge ended (${code})`)); });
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
const writer = {
  toJson: (p) => call('cr2w.toJson', { path: p }),
  fileToJson: (file) => call('cr2w.fileToJson', { file }),
  fromJson: (outFile, source) => call('cr2w.fromJson', { outFile, ...source }),
};

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-clones-'));
const names = (await filesEnding({ search: (query, limit) => call('archive.search', { query, limit }) }, '.effect')).filter((_, i) => i % Number(nth) === 0);
const tally = { same: 0, differs: 0, failed: 0 };
const told = [];
/** The first value that is not the same, by its path. */
const firstOther = (a, b, at = '') => {
  if (Object.is(a, b)) return null;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return `${at}: ${JSON.stringify(a)?.slice(0, 60)} / ${JSON.stringify(b)?.slice(0, 60)}`;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const o = firstOther(a[k], b[k], `${at}.${k}`); if (o) return o; }
  return null;
};
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < names.length) {
    const i = at++;
    const file = path.join(T, `${i}.effect`);
    const to = `edgefx\\copy_${i}.effect`;
    try {
      await copyEffect(writer, { path: names[i] }, to, file);
      // What was asked for, against what the file says. The clone's names are checked by its unit tests.
      const want = cloneEffect(JSON.parse((await writer.toJson(names[i])).json), to).Data;
      const got = JSON.parse((await writer.fileToJson(file)).json).Data;
      const other = print(want) === print(got) ? null : firstOther(want, got);
      tally[other ? 'differs' : 'same']++;
      if (other) told.push(`${names[i]} ${other}`);
    } catch (e) {
      tally.failed++;
      told.push(`${names[i]} ${e.message}`);
    }
    fs.rmSync(file, { force: true });
  }
}));
console.log(`${names.length} effects`, tally);
for (const line of told.slice(0, 30)) console.log(' ', line);
fs.rmSync(T, { recursive: true, force: true });
bridge.stdin.end();
