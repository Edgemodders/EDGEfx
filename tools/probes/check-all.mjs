// Runs Check the Packed Copy over every effect and particle file of the game, and counts what it says.
// Reads the player's own game through REDbridge and writes nothing.
//
//   node tools/probes/check-all.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>"
//
// Needs Node 24 (it runs the TypeScript as it is).
import { spawn } from 'node:child_process';
import { filesEnding } from '../../src/effects/catalog.ts';
import { checkFile } from '../../src/particles/check.ts';

const [exe, game] = process.argv.slice(2);
if (!exe || !game) { console.error('Usage: node tools/probes/check-all.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>"'); process.exit(2); }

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
const files = [...await filesEnding(reader, '.effect'), ...await filesEnding(reader, '.particle')];
const verdicts = {};
const kinds = {};
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < files.length) {
    const path = files[at++];
    for (const e of checkFile(path, JSON.parse((await call('cr2w.toJson', { path })).json)).emitters) {
      verdicts[e.verdict] = (verdicts[e.verdict] ?? 0) + 1;
      if (e.verdict !== 'differs') continue;
      for (const n of e.notes) { const k = n.replace(/says .*$/, 'says ...').replace(/: the curve differs.*/, ': its curve differs'); kinds[k] = (kinds[k] ?? 0) + 1; }
    }
  }
}));
bridge.stdin.end();
const total = Object.values(verdicts).reduce((a, b) => a + b, 0);
console.log(`${files.length} files, ${total} emitters`, verdicts);
console.log('What the emitters that disagree say, most often first:');
for (const [k, v] of Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${String(v).padStart(6)}  ${k}`);
