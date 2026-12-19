// Gives emitters of the game's own effects another sheet, in each way of playing, and checks that the packed copy still
// agrees with the readable side, and that the sheet reads back as set. Reads the game's files, writes nothing.
//
//   node tools/probes/picture-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>" [every nth effect, 12]
import { spawn } from 'node:child_process';
import { filesEnding } from '../../src/effects/catalog.ts';
import { changeFile } from '../../src/particles/change.ts';
import { checkFile } from '../../src/particles/check.ts';
import { cloneEffect, particleSystems, print } from '../../src/particles/effect.ts';
import { handles } from '../../src/particles/renderData.ts';
import { playOf, sheetOf } from '../../src/particles/sheet.ts';

const [exe, game, nth = '12'] = process.argv.slice(2);
const p = spawn(exe, ['--game', game], { stdio: ['pipe', 'pipe', 'ignore'] });
let buf = Buffer.alloc(0); let n = 0; const waiting = new Map();
p.stdout.on('data', (d) => {
  buf = Buffer.concat([buf, d]);
  for (;;) {
    const h = buf.indexOf('\r\n\r\n'); if (h < 0) return;
    const len = +/content-length:\s*(\d+)/i.exec(buf.subarray(0, h).toString())[1]; if (buf.length < h + 4 + len) return;
    const m = JSON.parse(buf.subarray(h + 4, h + 4 + len).toString()); buf = buf.subarray(h + 4 + len);
    waiting.get(m.id)?.(m.result); waiting.delete(m.id);
  }
});
const call = (method, params) => new Promise((ok) => { waiting.set(++n, ok); const b = Buffer.from(JSON.stringify({ jsonrpc: '2.0', id: n, method, params })); p.stdin.write(`Content-Length: ${b.length}\r\n\r\n`); p.stdin.write(b); });

const files = (await filesEnding({ search: (query, limit) => call('archive.search', { query, limit }) }, '.effect')).filter((_, i) => i % Number(nth) === 0);
const PLAYS = [{ how: 'life', pictures: 25 }, { how: 'speed', aSecond: 12 }, { how: 'one' }];
const count = { effects: 0, emitters: 0, changed: 0, broken: 0, left: new Map() };
for (const file of files) {
  const json = JSON.parse((await call('cr2w.toJson', { path: file }))?.json ?? 'null');
  if (!json) continue;
  count.effects++;
  const all = particleSystems(json).flatMap((s) => s.system.emitters ?? []).length;
  for (let i = 0; i < all; i++) {
    const copy = cloneEffect(json, 'edgefx\\checked.effect');
    const was = checkFile('was', copy).emitters[i]?.verdict;
    const r = handles(copy);
    const e = particleSystems(copy, r).flatMap((s) => (s.system.emitters ?? []).map(r))[i];
    if (!e || !sheetOf(r(e.localMaterialInstance), r)) continue;
    count.emitters++;
    const play = playOf(e, r) ? PLAYS[count.emitters % 3] : undefined;
    const [done] = changeFile(copy, [{ what: 'picture', sheet: { path: 'edgefx\\checked_picture.xbm', columns: 5, rows: 5, noAlpha: 0 }, ...(play ? { play } : {}) }], i).slice(i, i + 1);
    if (!done.did.length) { const why = (done.skipped ?? 'nothing').slice(0, 70); count.left.set(why, (count.left.get(why) ?? 0) + 1); continue; }
    const back = JSON.parse(print(copy));
    const rb = handles(back);
    const b = particleSystems(back, rb).flatMap((s) => (s.system.emitters ?? []).map(rb))[i];
    const sheet = sheetOf(rb(b.localMaterialInstance), rb);
    const now = checkFile('now', back).emitters[i].verdict;
    const right = sheet.path === 'edgefx\\checked_picture.xbm' && sheet.columns === 5 && sheet.rows === 5 && (!play || playOf(b, rb).how === play.how);
    if (!right || (now !== was && !(now === 'rounding' || now === 'same'))) { count.broken++; if (count.broken < 6) console.log('BROKEN', file, e.editorName, was, '->', now, JSON.stringify(sheet)); } else count.changed++;
  }
}
console.log(`${count.effects} effects, ${count.emitters} emitters with a picture: ${count.changed} changed and right, ${count.broken} broken, left as they were:`);
for (const [why, k] of [...count.left].sort((a, b) => b[1] - a[1])) console.log(`  ${k}  ${why}`);
p.stdin.end();
