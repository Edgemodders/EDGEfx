// Makes every plain new effect Create offers, from the game's own files, writes it, reads it back, and checks that its
// packed copy agrees and that its page would say what was asked. Then that each of the game's effects Create starts
// from is there, and takes a colour. Writes only to a temporary folder.
//
//   node tools/probes/create-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>"
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { COLOURS } from '../../src/effects/colours.ts';
import { describeEffect } from '../../src/effects/describe.ts';
import { changeFile } from '../../src/particles/change.ts';
import { checkFile } from '../../src/particles/check.ts';
import { cloneEffect, print } from '../../src/particles/effect.ts';
import { readMaterials } from '../../src/particles/paint.ts';
import { alike } from '../../src/particles/renderData.ts';
import { BASE, PUFF, STARTS, makeEffect } from '../../src/work/create.ts';

const [exe, game] = process.argv.slice(2);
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
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-create-'));
let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
try {
  const base = JSON.parse((await call('cr2w.toJson', { path: BASE })).json);
  for (const how of ['once', 'steady', 'many', 'rising']) {
    const made = makeEffect(base, `edgefx\\${how}.effect`, { how, seconds: 2.5, metres: 1.5, rgb: COLOURS.blue, sheet: PUFF });
    const file = path.join(dir, `${how}.effect`);
    const wrote = await call('cr2w.fromJson', { json: print(made), outFile: file });
    if (!fs.existsSync(file)) { check(false, `${how} is written: ${JSON.stringify(wrote).slice(0, 200)}`); continue; }
    const back = JSON.parse((await call('cr2w.fileToJson', { file })).json);
    const info = describeEffect(`edgefx\\${how}.effect`, back);
    const e = info.systems[0].emitters[0];
    check(alike(back.Data.RootChunk.events.length, made.Data.RootChunk.events.length) && checkFile('x', back).emitters.every((x) => x.verdict === 'same' || x.verdict === 'rounding'), `${how}: reads back, and its packed copy agrees (${checkFile('x', back).emitters.map((x) => x.verdict)})`);
    check(info.loops === (how === 'steady' || how === 'rising') && e.picture?.path === PUFF.path && e.play?.pictures === 64, `${how}: loops ${info.loops}, ${info.length} s; ${JSON.stringify(e).slice(0, 700)}`);
  }
  for (const s of STARTS.filter((x) => x.path)) {
    const json = JSON.parse((await call('cr2w.toJson', { path: s.path }))?.json ?? 'null');
    if (!json) { check(false, `${s.label}: ${s.path} is not in the game`); continue; }
    const copy = cloneEffect(json, 'edgefx\\start.effect');
    const bridge = { toJson: (x) => call('cr2w.toJson', { path: x }) };
    const done = changeFile(copy, [{ what: 'colour', rgb: COLOURS.blue }], undefined, await readMaterials(bridge, copy));
    check(done.some((x) => x.did.length), `${s.label}: ${done.filter((x) => x.did.length).length} of ${done.length} take blue`);
  }
} catch (e) { bad++; console.error(e); } finally { fs.rmSync(dir, { recursive: true, force: true }); p.stdin.end(); }
console.log(bad ? `${bad} FAILED` : 'all ok');
process.exitCode = bad ? 1 : 0;
