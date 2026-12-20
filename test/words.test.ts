// Pictures from words (src/work/words.ts): what is asked, what is done with the answer, and what is kept; and the
// Create view's form. The image service is a stand-in on this PC: nothing is paid for.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as http from 'node:http';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { createForm } from '../src/effects/createHtml.ts';
import { madeCard, madeKey } from '../src/effects/pictureHtml.ts';
import { STARTS } from '../src/work/create.ts';
import { readPng, writePng } from '../src/work/png.ts';
import { draw, madeBefore, nameFrom, promptFor, readWords, ready } from '../src/work/words.ts';

/** A picture with the same light everywhere. */
const flat = (side: number, light: number) => ({ width: side, height: side, data: new Uint8Array(side * side * 4).map((_, i) => (i % 4 === 3 ? 255 : light)) });

test('a sheet is asked for as one picture of 64 frames, a lone one without a grid', () => {
  const sheet = promptFor('sheet', '  a puff of\n blue smoke. ');
  assert.match(sheet, /exactly 64 frames .* 8 by 8 grid .* Each cell shows a puff of blue smoke, always/);
  assert.match(sheet, /white and grey only/);
  assert.doesNotMatch(promptFor('one', 'a star'), /grid of|frames/);
});

test('a picture made ready: the dark is clear, the middle of each cell whole, its edge faded out', () => {
  const p = ready(flat(64, 200), 8);
  const at = (x: number, y: number) => [...p.data.slice((y * 64 + x) * 4, (y * 64 + x) * 4 + 4)];
  assert.ok(at(4, 4)[3] > 250 && at(60, 28)[3] > 250);
  assert.ok(at(0, 0)[3] === 0 && at(8, 4)[3] < 80 && at(7, 4)[3] < 80);
  assert.throws(() => ready(flat(64, 3), 8), /empty/);
});

test('a name and the form come from the words', () => {
  assert.equal(nameFrom('a burst of blue magic with curling sparks'), 'Burst Blue Magic Curling');
  assert.equal(nameFrom('дым'), 'New Effect');
  assert.deepEqual(readWords('a burst of blue magic with golden sparks'), { start: 'once', colour: 'blue' });
  assert.deepEqual(readWords('Steam rising from a vent'), { start: 'rising' });
  assert.deepEqual(readWords('a swarm of fireflies, greenish'), { start: 'many', colour: 'green' });
  assert.deepEqual(readWords('a looping violet portal'), { start: 'steady', colour: 'purple' });
  assert.deepEqual(readWords('a redwood leaf'), { start: 'once' });
  assert.deepEqual(readWords(' '), {});
});

test('what is drawn is kept as it came and made ready, and the key goes only in the request', async () => {
  const asked: { url?: string; auth?: string; body: any }[] = [];
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (d) => { body += d; });
    req.on('end', () => {
      asked.push({ url: req.url, auth: req.headers.authorization, body: body && JSON.parse(body) });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(req.url === '/v1/models' ? { data: [{ id: 'gpt-image-9-mini' }, { id: 'gpt-image-2.6-sunburst' }] } : { data: [{ b64_json: writePng(flat(64, 180)).toString('base64') }], usage: { output_tokens: 5 } }));
    });
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-words-'));
  process.env.EDGEFX_IMAGES = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  try {
    assert.deepEqual(madeBefore(root), []);
    await assert.rejects(draw('sheet', '  ', 'sk-test', root), /Describe it/);
    assert.equal(asked.length, 0);
    const made = await draw('sheet', 'grey smoke', 'sk-test', root);
    const [, request] = asked;
    assert.deepEqual([request.url, request.auth, request.body.model, request.body.size, request.body.quality], ['/v1/images/generations', 'Bearer sk-test', 'gpt-image-2.6-sunburst', '2048x2048', 'high']);
    assert.equal(readPng(fs.readFileSync(made.file)).width, 64);
    assert.deepEqual(madeBefore(root), [made]);
    assert.equal(fs.readdirSync(root).length, 3);
    for (const f of fs.readdirSync(root)) assert.ok(!fs.readFileSync(path.join(root, f)).includes('sk-test'));
    assert.match(madeKey(made), /^made:grey_smoke-\d+_8x8\.png$/);
    assert.match(madeCard({ ...made, words: '<b>' }), /data-words="&lt;b&gt;"/);
  } finally {
    delete process.env.EDGEFX_IMAGES;
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the Create form offers every start, and says what a press costs', () => {
  const html = createForm();
  for (const s of STARTS) assert.ok(html.includes(`value="${s.id}"`), s.id);
  assert.match(html, /title="Costs about \$0\.11 each press[^>]*>Generate</);
  assert.equal(new Set(STARTS.map((s) => s.id)).size, STARTS.length);
});
