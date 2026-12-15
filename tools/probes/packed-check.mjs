// Packs the modules of every emitter in the game and compares the result with the packed copy the
// game ships. Reads the player's own game through REDbridge and writes nothing.
//
//   node tools/probes/packed-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [path filter]
//
// Needs Node 24 (it runs the TypeScript as it is).
import { spawn } from 'node:child_process';
import { OTHER_INIT_BITS, open, packModules } from '../../src/particles/packed.ts';

const [exe, game, filter = ''] = process.argv.slice(2);
if (!exe || !game) { console.error('Usage: node tools/probes/packed-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [path filter]'); process.exit(2); }

// REDbridge's protocol: JSON-RPC 2.0 on stdin and stdout, framed with Content-Length.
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
    if (!w) continue;
    waiting.delete(answer.id);
    if (answer.error) w.no(new Error(answer.error.message));
    else w.ok(answer.result);
  }
});
const call = (method, params = {}) => new Promise((ok, no) => {
  const id = ++calls;
  waiting.set(id, { ok, no });
  const body = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id, method, params }));
  bridge.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
  bridge.stdin.write(body);
});

// The same bytes but for floats that differ in their last bits only.
function onlyRounding(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length;) {
    if (a[i] === b[i]) { i++; continue; }
    let next = 0;
    for (let o = Math.max(0, i - 3); o <= i && o + 4 <= a.length && !next; o++) {
      const x = a.readFloatLE(o), y = b.readFloatLE(o);
      if (Math.abs(x - y) <= 2e-5 * Math.max(Math.abs(x), Math.abs(y), 1e-2)) next = o + 4;
    }
    if (!next) return false;
    i = next;
  }
  return true;
}

const tally = { exact: 0, 'only rounding': 0, differs: 0, 'cannot pack': 0 };
const byVersion = {};
const reasons = {};
const files = new Set();
for (const kind of ['.effect', '.particle']) for (const item of (await call('archive.search', { query: kind, limit: 20000 })).items) if (item.name?.endsWith(kind) && item.name.includes(filter)) files.add(item.name);
const list = [...files];
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < list.length) {
    const { Data } = JSON.parse((await call('cr2w.toJson', { path: list[at++] })).json);
    for (const system of [Data.RootChunk, ...(Data.EmbeddedFiles ?? []).map((x) => open(x.Content))]) {
      for (const handle of system?.emitters ?? []) {
        const e = open(handle);
        const blob = e && open(e.renderResourceBlob);
        if (!blob) continue;
        const info = blob.header.emitterInfo;
        const shipped = Buffer.from(blob.updaterData.data?.Bytes ?? '', 'base64');
        let result;
        try {
          const p = packModules({ vertexDrawerType: info.vertexDrawerType, modules: e.modules });
          const masks = p.initializerSetMask === (BigInt(info.initializerSetMask) & ~OTHER_INIT_BITS) && p.modifierSetMask === BigInt(info.modifierSetMask) && p.modifOffset === blob.updaterData.modifOffset;
          result = masks && p.data.equals(shipped) ? 'exact' : masks && onlyRounding(p.data, shipped) ? 'only rounding' : 'differs';
        } catch (err) {
          result = 'cannot pack';
          reasons[err.message] = (reasons[err.message] ?? 0) + 1;
        }
        tally[result]++;
        (byVersion[blob.header.version] ??= { exact: 0, 'only rounding': 0, differs: 0, 'cannot pack': 0 })[result]++;
      }
    }
  }
}));
bridge.stdin.end();
const total = Object.values(tally).reduce((a, b) => a + b, 0);
console.log(`${list.length} files, ${total} emitters`);
console.log(tally, `right: ${((100 * (tally.exact + tally['only rounding'])) / total).toFixed(1)}%`);
console.log('by the version of the packed copy');
console.table(byVersion);
if (Object.keys(reasons).length) console.log(reasons);
