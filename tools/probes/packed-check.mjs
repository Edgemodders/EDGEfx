// Writes the render data of every emitter in the game again from its readable side, packed modules and
// the settings beside them, and compares the result with what the game ships. Reads the player's own game through REDbridge and writes nothing.
//
//   node tools/probes/packed-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [path filter]
//
// Needs Node 24 (it runs the TypeScript as it is).
import { spawn } from 'node:child_process';
import { filesEnding } from '../../src/effects/catalog.ts';
import { OTHER_INIT_BITS, open, packModules } from '../../src/particles/packed.ts';
import { alike, alikeBytes, besideData, handles } from '../../src/particles/renderData.ts';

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

const tally = { exact: 0, 'only rounding': 0, differs: 0, 'cannot pack': 0 };
const byVersion = {};
const reasons = {};
const beside = {};
const reader = { search: (query, limit) => call('archive.search', { query, limit }) };
const list = [];
for (const kind of ['.effect', '.particle']) {
  const every = await filesEnding(reader, kind);
  console.log(`${every.length} ${kind} files; the game has ${(await reader.search(kind, 1)).total}`);
  list.push(...every.filter((f) => f.includes(filter)));
}
let at = 0;
await Promise.all([1, 2, 3, 4].map(async () => {
  while (at < list.length) {
    const { Data } = JSON.parse((await call('cr2w.toJson', { path: list[at++] })).json);
    const resolve = handles(Data);
    for (const system of [Data.RootChunk, ...(Data.EmbeddedFiles ?? []).map((x) => open(x.Content))]) {
      for (const handle of system?.emitters ?? []) {
        const e = open(handle);
        const blob = e && open(e.renderResourceBlob);
        if (!blob) continue;
        const info = blob.header.emitterInfo;
        const shipped = Buffer.from(blob.updaterData.data?.Bytes ?? '', 'base64');
        const should = besideData(e, resolve);
        for (const [k, v] of Object.entries(should)) {
          const [side, key] = k.split('.');
          const b = (beside[k] ??= { same: 0, other: 0, 'newest version with another': null });
          if (alike(v, (side === 'info' ? info : blob.updaterData)[key])) b.same++;
          else { b.other++; b['newest version with another'] = Math.max(b['newest version with another'] ?? 0, blob.header.version); }
        }
        let result;
        try {
          const p = packModules({ vertexDrawerType: info.vertexDrawerType, modules: e.modules });
          const masks = p.initializerSetMask === (BigInt(info.initializerSetMask) & ~OTHER_INIT_BITS) && p.modifierSetMask === BigInt(info.modifierSetMask) && p.modifOffset === blob.updaterData.modifOffset;
          result = masks && p.data.equals(shipped) ? 'exact' : masks && alikeBytes(p.data, shipped) ? 'only rounding' : 'differs';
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
console.log('the packed modules, by the version of the render data');
console.table(byVersion);
console.log('the settings beside them');
console.table(beside);
if (Object.keys(reasons).length) console.log(reasons);
