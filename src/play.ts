// Play in the game: calls EDGEfx's app in the game (rednode/) through REDnode's editor channel, after
// the player's Allow there. While REDnode runs it writes %LOCALAPPDATA%\REDnode\editor.json with its
// port and a token made new each run; only the player's own programs can read that file, and the
// channel listens on 127.0.0.1 only. REDnode's docs/overlay-apps.md, "Editor tools: the editor
// channel"; the channel's handling follows EDGEdirector's src/channel.ts. No VS Code imports.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import manifest from '../rednode/rednode-app.json' with { type: 'json' };
import type { Entry } from './effects/catalog.ts';

/** The app this EDGEfx was built with: an older one in the game is asked to be updated. */
export const APP = manifest.id;
export const APP_VERSION: string = manifest.version;
/**
 * The oldest app this EDGEfx plays through: its calls (hello, play, swap, stop) are the same since 0.2.2. 0.2.3 only
 * offers them to assistants in a granted test session and takes no archive but EDGEfx's own, so an app in the game
 * that is not yet 0.2.3 still plays.
 */
export const APP_NEEDS = '0.2.2';
/** The REDnode whose channel can call a package's service. */
const REDNODE = '0.70.0';
/** The app that can swap an archive in, for Try in Game. */
const SWAPS = '0.2.0';

/** Why the game did not answer, so the extension can say what to do. */
export type Why = 'noRednode' | 'oldRednode' | 'noGame' | 'noApp' | 'olderApp' | 'denied' | 'failed';

export class NotPlayed extends Error {
  readonly why: Why;
  constructor(why: Why, message: string) {
    super(message);
    this.name = 'NotPlayed';
    this.why = why;
  }
}

/** Where and how an effect is played. */
export interface PlayRequest {
  path: string;
  /** Metres in front of V, and above V's feet. */
  ahead: number;
  up: number;
  /** For beams: how far above itself it points. */
  target?: number;
  /** An effect that ends by itself starts again after so many seconds, until stopped. */
  again?: number;
  /** In front of V (the default), or where V looks: where a line from the camera meets the world. */
  where?: 'ahead' | 'look';
}

/** A place that suits the kind of effect. The distance can be changed on the page. */
export function requestFor(e: Pick<Entry, 'path' | 'kind' | 'loops' | 'length' | 'beams'>, ahead?: number): PlayRequest {
  const low = /^(Fire|Smoke|Water|Explosions)/.test(e.kind);
  return {
    path: e.path, ahead: ahead ?? (e.kind === 'Explosions' ? 12 : 4), up: low ? 0.3 : 1.2,
    ...(e.beams ? { target: 2 } : {}), ...(e.loops ? {} : { again: Math.min(30, Math.max(2, e.length + 1)) }),
  };
}

/** Whether version a is before b. */
export function older(a: string, b: string): boolean {
  const [x, y] = [a, b].map((v) => v.split('.').map((n) => parseInt(n, 10) || 0));
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0);
  return false;
}

export const channelFile = () => path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'REDnode', 'editor.json');

async function ask(method: 'GET' | 'POST', call: string, body: unknown, file: string, timeout: number): Promise<Record<string, any>> {
  const gone = new NotPlayed('noRednode', 'The game is not running with REDnode.');
  let door: { port?: unknown; token?: unknown };
  try { door = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { throw gone; }
  if (typeof door.port !== 'number' || typeof door.token !== 'string') throw gone;
  let res: Response;
  try {
    res = await fetch(`http://127.0.0.1:${door.port}/editor/${call}`, {
      method, headers: { authorization: `Bearer ${door.token}`, ...(method === 'POST' ? { 'content-type': 'application/json' } : {}) },
      ...(method === 'POST' ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(timeout),
    });
  } catch (e) {
    if (/Timeout|Abort/.test((e as Error).name)) throw new NotPlayed('failed', 'The game did not answer in time.');
    throw gone; // the file stays behind when the game ends
  }
  const answer = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (res.ok && answer.ok !== false) return answer;
  const said = String(answer.reason || `REDnode answered ${res.status}`);
  if (res.status === 401) throw gone;
  throw new NotPlayed(res.status === 409 ? 'noGame' : res.status === 404 ? 'noApp' : res.status === 403 ? 'denied' : 'failed', said);
}

/** Calls a function of the app in the game. The first call waits for the player's Allow, up to REDnode's own 5 minutes. */
async function callApp<T>(fn: string, args: unknown[], file: string): Promise<T> {
  return (await ask('POST', 'service.call', { editor: 'EDGEfx', package: APP, call: fn, args }, file, 6 * 60 * 1000)).result as T;
}

async function ready(file: string): Promise<void> {
  const info = await ask('GET', 'info', undefined, file, 3000);
  if (older(String(info.version ?? '0'), REDNODE)) throw new NotPlayed('oldRednode', `REDnode ${info.version} is running; EDGEfx needs ${REDNODE} or later.`);
  if (info.connected !== true) throw new NotPlayed('noGame', 'The game is still starting.');
  const { version } = await callApp<{ version: string }>('hello', [], file);
  if (older(version, APP_NEEDS)) throw new NotPlayed('olderApp', `EDGEfx's app in the game is ${version}; this EDGEfx needs ${APP_NEEDS} or later (Install App puts ${APP_VERSION} in).`);
}

/** Where an effect went, when it was sent where V looks. */
export interface Played {
  onSurface?: boolean;
  /** Metres from the camera, and how far up it looks, in degrees (down is below 0). */
  metres?: number;
  pitch?: number;
}

/** Plays an effect in front of V or where V looks, in place of the one before. */
export async function play(request: PlayRequest, file = channelFile()): Promise<Played> {
  await ready(file);
  return (await callApp<Played | null>('play', [request], file)) ?? {};
}

/** Where it plays, in words. */
export function whereWords(request: Pick<PlayRequest, 'where' | 'ahead'>, played: Played = {}): string {
  if (request.where !== 'look') return `${request.ahead} m in front of V`;
  if (played.metres === undefined) return 'where V looks';
  const up = played.pitch ?? 0;
  const way = up > 2 ? `, looking ${up} degrees up` : up < -2 ? `, looking ${-up} degrees down` : ', looking level';
  return played.onSurface ? `where V looks, ${played.metres.toFixed(1)} m away${way}` : `in the air ${Math.round(played.metres)} m away, since V looks at nothing solid${way}`;
}

/** Puts EDGEfx's own archive into the running game (Try in Game). The app has to be one that can. */
export async function swap(archive: string, file = channelFile()): Promise<{ ms: number }> {
  await ready(file);
  return callApp<{ ms: number }>('swap', [archive], file);
}

/** Stops what plays. Answers whether anything did. */
export async function stop(file = channelFile()): Promise<boolean> {
  return (await callApp<{ stopped: boolean }>('stop', [], file)).stopped;
}
