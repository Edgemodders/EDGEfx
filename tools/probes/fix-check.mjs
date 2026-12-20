// Fixes every emitter of the game whose packed copy says something else than its readable side (Fix, on the report of
// Check the Packed Copy), in memory, and checks that the two then agree and that no other emitter changed.
// Reads the player's own game through REDbridge and writes nothing.
//
//   node tools/probes/fix-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth file, 1]
import { spawn } from 'node:child_process';
import { filesEnding } from '../../src/effects/catalog.ts';
import { changeFile } from '../../src/particles/change.ts';
import { checkFile } from '../../src/particles/check.ts';
import { print } from '../../src/particles/effect.ts';

const [exe, game, nth = '1'] = process.argv.slice(2);
const bridge = spawn(exe, ['--game', game], { stdio: ['pipe', 'pipe', 'ignore'] });
let buffer = Buffer.alloc(0); let calls = 0; const waiting = new Map();
bridge.stdout.on('data', (d) => {
  buffer = Buffer.concat([buffer, d]);
  for (;;) {
    const head = buffer.indexOf('\r\n\r\n'); if (head < 0) return;
    const size = Number(/content-length:\s*(\d+)/i.exec(buffer.subarray(0, head).toString())[1]); if (buffer.length < head + 4 + size) return;
    const a = JSON.parse(buffer.subarray(head + 4, head + 4 + size).toString()); buffer = buffer.subarray(head + 4 + size);
    waiting.get(a.id)?.(a.result ?? { error: a.error }); waiting.delete(a.id);
  }
});
const call = (method, params) => new Promise((ok) => { waiting.set(++calls, ok); const b = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id: calls, method, params })); bridge.stdin.write(`Content-Length: ${b.length}\r\n\r\n`); bridge.stdin.write(b); });
const reader = { search: (query, limit) => call('archive.search', { query, limit }) };
const files = [...await filesEnding(reader, '.effect'), ...await filesEnding(reader, '.particle')].filter((_, i) => i % Number(nth) === 0);
const n = { emitters: 0, differ: 0, fixed: 0, left: 0, wrong: 0 };
const why = new Map();
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < files.length) {
    const path = files[at++];
    const json = JSON.parse((await call('cr2w.toJson', { path })).json ?? 'null');
    if (!json) continue;
    const before = checkFile(path, json).emitters;
    n.emitters += before.length;
    if (!before.some((e) => e.verdict === 'differs')) continue;
    const done = changeFile(json, [{ what: 'fix' }]);
    const after = checkFile(path, JSON.parse(print(json))).emitters;
    before.forEach((b, i) => {
      if (b.verdict !== 'differs') { if (after[i].verdict !== b.verdict) { n.wrong++; console.log('CHANGED', path, b.name, b.verdict, after[i].verdict); } return; }
      n.differ++;
      if (done[i].did.length && ['same', 'rounding'].includes(after[i].verdict)) n.fixed++;
      else if (!done[i].did.length && after[i].verdict === 'differs') { n.left++; const k = done[i].skipped ?? 'nothing said'; why.set(k, (why.get(k) ?? 0) + 1); } else { n.wrong++; console.log('WRONG', path, b.name, done[i], after[i].verdict); }
    });
  }
}));
bridge.stdin.end();
console.log(`${files.length} files`, n);
for (const [k, v] of [...why].sort((a, b) => b[1] - a[1])) console.log(`  left ${v}: ${k}`);
process.exitCode = n.wrong ? 1 : 0;
