// Saving a change (src/work/changeIt.ts) and Remove (src/work/partIt.ts): changes to one file one at a time, none lost, and
// Remove takes nothing when the page that asked was out of date. A stand-in for REDbridge keeps the file as JSON on disk.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { rewrite } from '../src/work/changeIt.ts';
import { removeOne } from '../src/work/partIt.ts';

/** REDbridge, as far as saving goes: reading is slow, so two changes at once would both read the old file. */
function bridge() {
  return {
    async fileToJson(file: string) { const json = fs.readFileSync(file, 'utf8'); await new Promise((r) => setTimeout(r, 20)); return { json }; },
    async fromJson(out: string, source: { json: string }) { await new Promise((r) => setTimeout(r, 5)); fs.writeFileSync(out, source.json); },
    async toJson() { return { json: null }; },
  };
}

function scratch(json: object): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-rewrite-'));
  const file = path.join(dir, 'mine.effect');
  fs.writeFileSync(file, JSON.stringify(json));
  return file;
}

test('changes to one file made at once are all saved, one after another', async () => {
  const file = scratch({ n: [] });
  const b = bridge();
  await Promise.all([1, 2, 3, 4].map((i) => rewrite(b, file, (json) => { json.n.push(i); })));
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')).n, [1, 2, 3, 4]);
  assert.deepEqual(fs.readdirSync(path.dirname(file)), ['mine.effect'], 'a temporary file was left');
  // One that fails saves nothing, and the next still runs.
  const failed = rewrite(b, file, () => { throw new Error('no'); });
  const next = rewrite(b, file, (json) => { json.n.push(5); });
  await assert.rejects(failed, /no/);
  await next;
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')).n, [1, 2, 3, 4, 5]);
});

test('Remove takes nothing when that place holds something else now', async () => {
  const light = (ruid: string) => ({ $type: 'effectTrackItemPointLight', timeBegin: 0, timeDuration: 1, ruid, color: { Red: 1, Green: 2, Blue: 3, Alpha: 255 } });
  const json = { Data: { RootChunk: { $type: 'worldEffect', length: 1, effectLoops: [], events: [{ HandleId: '0', Data: light('1') }, { HandleId: '1', Data: light('2') }], trackRoot: { HandleId: '2', Data: { $type: 'effectTrackGroup', tracks: [{ HandleId: '3', Data: { $type: 'effectTrack', items: [{ HandleRefId: '0' }, { HandleRefId: '1' }] } }] } } }, EmbeddedFiles: [] } };
  const file = scratch(json);
  const to = { file, gamePath: 'edgefx\\mine.effect' };
  await assert.rejects(removeOne(bridge() as any, to, { item: 1 }, undefined, 'Smoke'), /out of date.*Nothing was removed/);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).Data.RootChunk.events.length, 2);
  await removeOne(bridge() as any, to, { item: 1 }, undefined, 'Light'); // what the page calls it
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).Data.RootChunk.events.length, 1);
});
