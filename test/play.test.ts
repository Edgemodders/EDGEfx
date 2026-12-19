// Play in the game (src/play.ts), against a stand-in for REDnode's editor channel.
//   node --test test/*.test.ts
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import { after, before, test } from 'node:test';
import { APP, APP_VERSION, type NotPlayed, older, play, requestFor, stop, whereWords } from '../src/play.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-'));
const door = path.join(dir, 'editor.json');
let info: object = { ok: true, version: '0.98.1', connected: true };
let answer: (call: string) => [number, object] = () => [200, { ok: true, result: null }];
const calls: any[] = [];
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => { body += d; });
  req.on('end', () => {
    const send = (status: number, value: object) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); };
    if (req.headers.authorization !== 'Bearer made-up') return send(401, { ok: false, reason: 'no' });
    if (req.url === '/editor/info') return send(200, info);
    const b = JSON.parse(body);
    calls.push(b);
    if (b.call === 'hello') { const [status, value] = answer('hello'); return send(status, status === 200 && (value as any).result === null ? { ok: true, result: { version: APP_VERSION } } : value); }
    const [status, value] = answer(b.call);
    send(status, value);
  });
});
before(() => new Promise<void>((r) => { server.listen(0, '127.0.0.1', r); }));
after(() => server.close());
const token = (t: string) => fs.writeFileSync(door, JSON.stringify({ port: (server.address() as { port: number }).port, token: t }));
const why = (p: Promise<unknown>) => p.then(() => 'played', (e: NotPlayed) => e.why);
const request = { path: 'a.effect', ahead: 4, up: 1 };

test('an effect is played by name, after the app says hello', async () => {
  token('made-up');
  calls.length = 0;
  await play(request, door);
  assert.deepEqual(calls.map((c) => [c.editor, c.package, c.call]), [['EDGEfx', APP, 'hello'], ['EDGEfx', APP, 'play']]);
  assert.deepEqual(calls[1].args, [request]);
  answer = () => [200, { ok: true, result: { stopped: true } }];
  assert.equal(await stop(door), true);
});

test('every refusal has its reason', async () => {
  assert.equal(await why(play(request, path.join(dir, 'none.json'))), 'noRednode');
  token('another run');
  assert.equal(await why(play(request, door)), 'noRednode');
  token('made-up');
  for (const [status, reason] of [[409, 'noGame'], [404, 'noApp'], [403, 'denied'], [422, 'failed']] as const) {
    answer = () => [status, { ok: false, reason: 'words' }];
    assert.equal(await why(play(request, door)), reason);
  }
  answer = () => [200, { ok: true, result: { version: '0.0.1' } }];
  assert.equal(await why(play(request, door)), 'olderApp');
  info = { ok: true, version: '0.69.9', connected: true };
  assert.equal(await why(play(request, door)), 'oldRednode');
  info = { ok: true, version: '0.98.1', connected: false };
  assert.equal(await why(play(request, door)), 'noGame');
});

test('versions are compared number by number', () => {
  assert.ok(older('0.9.0', '0.70.0') && older('1.2', '1.2.1') && !older('0.70.0', '0.70.0') && !older('1.0.0', '0.99.9'));
});

test('where an effect plays suits its kind; one that ends starts again, a beam has a target', () => {
  const e = { path: 'a.effect', kind: 'Fire', loops: true, length: 2, beams: false };
  assert.deepEqual(requestFor(e), { path: 'a.effect', ahead: 4, up: 0.3 });
  assert.deepEqual(requestFor({ ...e, kind: 'Explosions', loops: false, length: 5 }), { path: 'a.effect', ahead: 12, up: 0.3, again: 6 });
  assert.deepEqual(requestFor({ ...e, kind: 'Lights and lasers', beams: true }, 8), { path: 'a.effect', ahead: 8, up: 1.2, target: 2 });
  assert.equal(requestFor({ ...e, loops: false, length: 600 }).again, 30);
});

test('where it went is said in words, with how far and which way V looked', () => {
  assert.equal(whereWords({ where: 'ahead', ahead: 4 }), '4 m in front of V');
  assert.equal(whereWords({ where: 'look', ahead: 4 }, { onSurface: true, metres: 12.34, pitch: 25 }), 'where V looks, 12.3 m away, looking 25 degrees up');
  assert.equal(whereWords({ where: 'look', ahead: 4 }, { onSurface: false, metres: 40, pitch: -1 }), 'in the air 40 m away, since V looks at nothing solid, looking level');
});
