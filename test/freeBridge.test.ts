// The MCP server's own REDbridge ends when idle and at REDcode's Stop REDbridge (EDGEfx #2): src/mcp/redbridge.ts and
// src/mcp/freeBridge.ts, against a stand-in REDbridge of a few lines run by Node, and a scratch folder for REDcode's.
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { answerOnce } from '../src/mcp/freeBridge.ts';
import { RedBridge } from '../src/mcp/redbridge.ts';

/** A REDbridge that answers every call with its method's name, after `slow` ms for the method "slow". */
function standIn(dir: string): string {
  const file = path.join(dir, 'bridge.cjs');
  fs.writeFileSync(file, `let b = Buffer.alloc(0);
process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); for (;;) { const h = b.indexOf('\\r\\n\\r\\n'); if (h < 0) return; const n = +/Content-Length: (\\d+)/.exec(b.subarray(0, h).toString())[1]; if (b.length < h + 4 + n) return; const m = JSON.parse(b.subarray(h + 4, h + 4 + n).toString()); b = b.subarray(h + 4 + n);
  const send = () => { const s = JSON.stringify({ jsonrpc: '2.0', id: m.id, result: m.method }); process.stdout.write('Content-Length: ' + Buffer.byteLength(s) + '\\r\\n\\r\\n' + s); };
  m.method === 'slow' ? setTimeout(send, 300) : send(); } });`);
  return file;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('an idle REDbridge is ended, and the next call starts it again', async () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-free-'));
  const bridge = new RedBridge({ exe: process.execPath, args: [standIn(T)], idleMs: 150 });
  try {
    assert.equal(await bridge.call('archive.search'), 'archive.search');
    assert.ok(bridge.running);
    await wait(400);
    assert.equal(bridge.running, false, 'ended after its idle time');
    assert.equal(await bridge.call('cr2w.toJson'), 'cr2w.toJson');
    assert.ok(bridge.running, 'started again');
  } finally { bridge.stop(); fs.rmSync(T, { recursive: true, force: true }); }
});

test('Stop REDbridge: busy while a call runs or just ran, freed otherwise, nothing when it is off', async () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-free-'));
  const bridge = new RedBridge({ exe: process.execPath, args: [standIn(T)] });
  try {
    assert.equal(bridge.free(), 'off');
    const slow = bridge.call('slow');
    await wait(50);
    assert.equal(bridge.free(), 'busy', 'a call runs');
    await slow;
    assert.equal(bridge.free(5000), 'busy', 'it ended a moment ago');
    assert.equal(bridge.free(0), 'freed');
    assert.equal(bridge.running, false);
  } finally { bridge.stop(); fs.rmSync(T, { recursive: true, force: true }); }
});

test("the answer goes in REDcode's folder, once for each request, and only for a new one whose id is plain", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-free-'));
  try {
    let asked = 0;
    const one = { pid: 4711, free: () => { asked++; return 'freed' as const; } };
    const seen = { id: '' };
    const ask = (id: string, at = new Date()) => {
      fs.mkdirSync(path.join(T, 'free', id), { recursive: true });
      fs.writeFileSync(path.join(T, 'free-request.json'), JSON.stringify({ id, at: at.toISOString(), pid: 1 }));
      answerOnce(() => one, 'assistant', T, seen);
    };
    ask('12-1798700000000');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(T, 'free', '12-1798700000000', '4711.json'), 'utf8')), { pid: 4711, tool: 'EDGEfx', where: 'assistant', result: 'freed' });
    answerOnce(() => one, 'assistant', T, seen);
    assert.equal(asked, 1, 'answered once');
    ask('13-1', new Date(Date.now() - 60_000));
    assert.equal(asked, 1, 'an old request is left');
    ask('../x');
    assert.equal(asked, 1, 'an id with other characters is left');
    answerOnce(() => ({ pid: undefined, free: () => 'off' as const }), 'assistant', T, { id: '' });
  } finally { fs.rmSync(T, { recursive: true, force: true }); }
});
