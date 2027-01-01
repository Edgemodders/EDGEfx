// REDcode's Stop REDbridge, the answering side, for EDGEfx's MCP server and the REDbridge it starts itself (EDGEfx #2).
// REDcode asks every program with a REDbridge of its own to end it while it is not using it, since each holds about
// 1 GB (https://edgemodders.github.io/REDcode/api.html, Stop REDbridge). Taken from REDcode's
// extensions/redcode/src/bridgeRest.ts, answerFree (MIT, Edgemodders). No VS Code imports.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

interface FreeRequest { id: string; at: string; pid: number }
/** What can be freed: EDGEfx's RedBridge. */
export interface Freeable { readonly pid: number | undefined; free(quietMs?: number): 'freed' | 'off' | 'busy' }

/** REDcode's folder of state, %LOCALAPPDATA%\REDcode, where the request and the answers are. */
export const stateDir = (env: NodeJS.ProcessEnv = process.env) => path.join(env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'REDcode');
/** Others keep a REDbridge used this short a time ago: it is likely in the middle of a longer job. */
const QUIET_MS = 5000;

function write(file: string, value: unknown): void {
  const part = `${file}.${process.pid}.part`;
  fs.writeFileSync(part, JSON.stringify(value));
  fs.renameSync(part, file);
}

/** Answers one request, if it is new and for now: ends the bridge unless it is busy, and says which. */
export function answerOnce(bridge: () => Freeable | undefined, where: string, dir: string, seen: { id: string }): void {
  let request: FreeRequest;
  try { request = JSON.parse(fs.readFileSync(path.join(dir, 'free-request.json'), 'utf8')) as FreeRequest; } catch { return; }
  if (!request.id || request.id === seen.id || !/^[\w-]+$/.test(request.id)) return;
  seen.id = request.id;
  if (Math.abs(Date.now() - Date.parse(request.at)) > 10_000) return;
  const one = bridge(), pid = one?.pid;
  if (!one || pid === undefined) return;
  const result = one.free(request.pid === process.pid ? 0 : QUIET_MS);
  if (result === 'off') return;
  try { write(path.join(dir, 'free', request.id, `${pid}.json`), { pid, tool: 'EDGEfx', where, result }); } catch { /* the one that asked has gone */ }
}

/** Watches REDcode's folder for a request, and answers each. Without a watch the bridge ends after its idle time only. */
export function answerFree(bridge: () => Freeable | undefined, where = 'assistant', dir = stateDir()): { dispose(): void } {
  const seen = { id: '' };
  let watcher: fs.FSWatcher | undefined;
  try {
    fs.mkdirSync(dir, { recursive: true });
    watcher = fs.watch(dir, (_event, file) => { if (!file || file.toLowerCase() === 'free-request.json') setTimeout(() => answerOnce(bridge, where, dir, seen), 50); });
    watcher.on('error', () => undefined);
    watcher.unref();
  } catch { /* no watch */ }
  return { dispose: () => watcher?.close() };
}
