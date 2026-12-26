// Runs EDGEfx's API for other extensions (src/api.ts) from end to end with the real REDbridge and the game's own files:
// the starts, a sheet made ready, a plain effect with that picture, a copy of the game's fire in a colour, a change of
// each, and play, with a stand-in for the game that only notes the archive it is given (it never reaches the game).
// Writes only into a temporary folder of its own, and checks that the Desk is not touched.
//
//   node tools/probes/api-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>"
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { makeApi } from '../../src/api.ts';
import { RedBridge } from '../../src/mcp/redbridge.ts';
import { writePng } from '../../src/work/png.ts';

const [exe, game] = process.argv.slice(2);
if (!exe || !game) throw new Error('node tools/probes/api-check.mjs <REDbridge.exe> "<Cyberpunk 2077 folder>"');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'edgefx-api-'));
process.env.EDGEFX_DESK = path.join(T, 'desk-must-stay-empty'); // where the Desk would be: nothing may go there
const bridge = new RedBridge({ exe, gamePath: game });
const asked = [];
const api = makeApi({
  game: async () => ({ bridge: bridge.client, dir: game }),
  staging: path.join(T, 'staging'),
  swap: async (archive) => { asked.push({ swap: archive, there: fs.existsSync(archive) }); return { ms: 1 }; },
  play: async (request) => { asked.push({ play: request }); return {}; },
  stop: async () => true,
}, 'probe');
let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };
try {
  check(api.apiVersion === 1, 'apiVersion 1');
  const starts = api.starts();
  check(starts.length === 14 && starts.filter((s) => s.takesPicture).map((s) => s.id).join() === 'once,steady,many,rising', `14 starts, the four plain ones take a picture: ${starts.map((s) => s.id).join(', ')}`);
  check(/8 by 8 grid/.test(api.sheetPrompt('green smoke', 'sheet')), 'sheetPrompt asks for an 8 by 8 sheet');

  // A sheet as an image service might send it: 512 by 512, a soft white blob in each of the 64 cells.
  const side = 512, cell = side / 8, data = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const [a, b] = [(x % cell) / cell - 0.5, (y % cell) / cell - 0.5];
    const v = Math.max(0, 1 - Math.hypot(a, b) * 3) * 255;
    data.set([v, v, v, 255], (y * side + x) * 4);
  }
  const came = path.join(T, 'came.png');
  fs.writeFileSync(came, writePng({ width: side, height: side, data }));
  const sheet = await api.readySheet(came, 'sheet', path.join(T, 'pictures'));
  check(sheet.columns === 8 && sheet.rows === 8 && /came_8x8\.png$/.test(sheet.file) && fs.existsSync(sheet.file), `readySheet: ${sheet.file}`);

  const into = path.join(T, 'run1');
  const made = await api.create({ name: 'Green Smoke', start: 'rising', colour: 'green', seconds: 3, picture: sheet, into });
  check(made.file.startsWith(into) && fs.existsSync(made.file) && /\.effect$/.test(made.gamePath), `create, plain with the picture: ${made.gamePath}`);
  check(made.sheet?.order === 'rows from the top left' && made.sheet.lasts?.min === 3 && made.sheet.lasts.max === 3 && made.sheet.perSecond === undefined, `its sheet: ${JSON.stringify(made.sheet)}`);
  const again = await api.create({ name: 'Green Smoke', start: 'rising', colour: 'green', into });
  check(again.file !== made.file && fs.existsSync(made.file), `the same name again is not written over: ${/[^\\/]+\.effect\.asset/.exec(again.file)?.[0]}`);
  const many = await api.create({ name: 'Scattered', start: 'many', seconds: 2, picture: sheet, into });
  check(many.sheet?.lasts?.min === 1.4 && many.sheet.lasts.max === 2, `many at once: each particle lives 1.4 to 2 s: ${JSON.stringify(many.sheet?.lasts)}`);
  const fire = await api.create({ name: 'Blue Fire', start: 'fire', colour: 'blue', into });
  check(fs.existsSync(fire.file) && !fire.sheet, `create, the game's fire in blue${fire.note ? `: ${fire.note}` : ''}`);
  await check((await api.create({ name: 'x', start: 'fire', picture: sheet, into }).then(() => '', (e) => e.message)).includes('own pictures'), "a picture with a copy of the game's effect is refused in words");

  const into2 = path.join(T, 'run2');
  const changed = await api.change(made.file, [{ what: 'size', times: 2 }, { what: 'colour', colour: 'red' }], into2);
  check(changed.file.startsWith(into2) && fs.existsSync(changed.file) && fs.existsSync(made.file) && /bigger|twice|size|2/.test(changed.said), `change, a copy in another folder: ${changed.said}`);
  const changedFire = await api.change(fire.file, [{ what: 'count', times: 0.5 }], into2);
  check(fs.existsSync(changedFire.file), `change the fire: ${changedFire.said}`);

  const where = await api.play(changed.file, { where: 'look' });
  check(asked.some((a) => a.swap && a.there) && asked.some((a) => a.play?.path === 'edgefx\\try\\playing.effect' && a.play.where === 'look'), `play packs it and plays it under the try path: ${where}`);
  check(await api.stop() === true, 'stop');
  check(!fs.existsSync(process.env.EDGEFX_DESK) || fs.readdirSync(process.env.EDGEFX_DESK).length === 0, 'nothing went onto the Desk');
} catch (e) {
  bad++;
  console.error(e);
} finally {
  bridge.stop?.();
  fs.rmSync(T, { recursive: true, force: true });
}
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
