// An effect's parts: added, taken away, and moved in time. A part added is a particle system of its own on the
// timeline, as the game's layered effects most often have them, so it has its own start. Seen in the game on
// 2026-12-20 (docs/testing.md, "Adding parts"). Works on WolvenKit's JSON of an .effect; nothing is read or written
// here. No VS Code imports.
import { randomBytes } from 'node:crypto';
import { cloneStem, particleSystems, print } from './effect.ts';
import { type Resolve, handles } from './renderData.ts';

type Json = Record<string, any>;

const must = <T>(x: T | null | undefined | false, what: string): T => { if (!x) throw new Error(what); return x; };
const rootOf = (file: Json): Json => { const r = file?.Data?.RootChunk; if (r?.$type !== 'worldEffect') throw new Error('Only an effect has parts.'); return r; };
const round = (x: number) => Number(x.toFixed(4));
/** Where the effect starts over, when it loops. */
const loopOf = (root: Json): { startTime: number; endTime: number } | undefined => root.effectLoops?.[0];

/** The next free numbers of a file: each handle and each buffer in it has one of its own. */
function free(file: Json): { handle: number; buffer: number } {
  const next = { handle: 0, buffer: 0 };
  const walk = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (v.HandleId !== undefined) next.handle = Math.max(next.handle, Number(v.HandleId) + 1);
    if (v.BufferId !== undefined) next.buffer = Math.max(next.buffer, Number(v.BufferId) + 1);
    for (const x of Object.values(v)) walk(x);
  };
  walk(file);
  return next;
}

/**
 * Copies a piece of one file so it can go into another. Every handle and buffer in it gets a number that is free there,
 * and a handle that points outside the piece brings along what it points at.
 */
export function piece<T>(value: T, from: Resolve, into: Json): T {
  const next = free(into);
  const now = new Map<string, string>();
  const copy = (v: any): any => {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(copy);
    const was = v.HandleId ?? v.HandleRefId;
    if (was === undefined) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'BufferId' ? String(next.buffer++) : copy(x)]));
    if (String(was) === '-1') return { ...v }; // nothing is there
    const known = now.get(String(was));
    if (known !== undefined) return { HandleRefId: known };
    const id = String(next.handle++);
    now.set(String(was), id);
    return { HandleId: id, Data: copy(from(v)) };
  };
  return copy(value);
}

/**
 * Once something is out of the file, what others still point at inside it comes back where the file first points at
 * it, in the file's own order, which is how the game's reader reads it: a handle is defined before anything points at
 * it, and only once. What comes back is walked too, so what it points at comes back after it; a handle it holds that
 * already came back earlier is pointed at there instead of defined again.
 */
function rehome(file: Json, gone: unknown): void {
  const lost = new Map<string, any>();
  const gather = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (v.HandleId !== undefined && 'Data' in v) lost.set(String(v.HandleId), v.Data);
    for (const x of Object.values(v)) gather(x);
  };
  gather(gone);
  if (!lost.size) return;
  const placed = new Set<string>();
  const walk = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) walk(x); return; }
    const ref = v.HandleRefId === undefined ? undefined : String(v.HandleRefId);
    if (ref !== undefined && lost.has(ref) && !placed.has(ref)) {
      delete v.HandleRefId;
      v.HandleId = ref;
      v.Data = lost.get(ref);
      placed.add(ref);
    } else if (v.HandleId !== undefined && 'Data' in v && lost.has(String(v.HandleId))) {
      const id = String(v.HandleId);
      if (placed.has(id)) { delete v.HandleId; delete v.Data; v.HandleRefId = id; return; } // defined earlier in the file
      placed.add(id);
    }
    for (const k of Object.keys(v)) walk(v[k]);
  };
  walk(file.Data);
}

/** Puts something on the timeline, on a track of its own, as the game's own effects mostly have it. */
function onTimeline(file: Json, item: Json): void {
  const root = rootOf(file);
  const tracks = must(handles(file)(root.trackRoot)?.tracks, 'This effect has no timeline EDGEfx can add to.');
  root.events.push(item);
  tracks.push({ HandleId: String(free(file).handle), Data: { $type: 'effectTrack', items: [{ HandleRefId: item.HandleId }] } });
}

const ruid = () => String(randomBytes(7).readUIntBE(0, 6));

/** A start that fits the effect, checked. */
function startAt(root: Json, at: number): number {
  if (!(at >= 0 && at <= 120)) throw new Error('A part can start from 0 to 120 seconds in.');
  const loop = loopOf(root);
  if (loop && at > loop.endTime - 0.05) throw new Error(`This effect starts over every ${round(loop.endTime)} s, so a part has to start before that.`);
  return round(at);
}

/**
 * A part that does not run on stops this far before the loop's end at the latest, so it is never taken later for one
 * that runs to the end, and stretched.
 */
const SHY = 0.01;

/**
 * How long a new part lasts on this timeline, from where it starts. In a loop, one that fits before the loop's end keeps
 * its length; one that runs on, or is too long for the rest of the loop, runs to the loop's end, and keeps ending there.
 */
function fit(root: Json, item: Json, lasts: number, runsOn = false): void {
  const loop = loopOf(root);
  item.timeDuration = loop && (runsOn || item.timeBegin + lasts > loop.endTime - SHY) ? round(loop.endTime - item.timeBegin) : lasts;
}

/** Where the last thing on the timeline ends. */
function lastEnd(file: Json): number {
  const r = handles(file);
  return Math.max(0, ...rootOf(file).events.map((h: Json) => r(h)).filter((x: Json | undefined) => x && x.$type !== 'effectTrackItemLoopMarker').map((x: Json) => Number(x.timeBegin ?? 0) + Number(x.timeDuration ?? 0)));
}

/**
 * Makes a change to the timeline, and an effect that plays once keeps fitting it: as long as its last part, and any
 * time it had after that kept. Growing and shrinking alike, so a part moved late and back leaves it as it was. An
 * effect whose parts already ran past its end, as about one in twenty of the game's own that play once do, keeps its
 * length: nothing in the file says what it was before a change, so only that keeps a move there and back exact.
 */
function keepingLength<T>(file: Json, change: () => T): T {
  const root = rootOf(file);
  if (loopOf(root)) return change();
  const length = Number(root.length ?? 0);
  const before = lastEnd(file);
  const out = change();
  const after = lastEnd(file);
  if (after === before) return out;
  if (length >= before - 0.0001) root.length = round(after + (length - before));
  return out;
}

/** The particle system at a place in an effect, with its file and its item on the timeline. */
function systemAt(file: Json, resolve: Resolve, at: number): { name: string; system: Json; embedded: Json; event: Json | undefined } {
  const { name, system } = must(particleSystems(file, resolve)[at], `It has no particle system ${at + 1}.`);
  const text = (n: any) => String(n && typeof n === 'object' ? n.$value : n);
  const embedded = file.Data.EmbeddedFiles.find((f: Json) => text(f.FileName) === name);
  const event = rootOf(file).events.find((h: Json) => { const x = resolve(h); return x?.$type === 'effectTrackItemParticles' && x.particleSystem?.DepotPath?.$value === name; });
  return { name, system, embedded, event };
}

/**
 * Adds one emitter of another effect, or one whole particle system of it, as a new part. `from` is not changed.
 * Answers the place of the new particle system.
 */
export function addPart(file: Json, gamePath: string, from: Json, which: { system: number; emitter?: number }, o: { at?: number; name?: string } = {}): number {
  const root = rootOf(file);
  const at = startAt(root, o.at ?? 0);
  const other = handles(from);
  const { system, embedded, event } = systemAt(from, other, which.system);
  if (!event) throw new Error('That part is not on its own effect\'s timeline, so EDGEfx cannot tell how it plays.');
  const emitters: Json[] = which.emitter === undefined ? system.emitters : [must(system.emitters?.[which.emitter], `It has no emitter ${(which.emitter ?? 0) + 1} there.`)];
  if (!emitters?.length) throw new Error('That particle system has no emitters.');
  const stem = cloneStem(gamePath);
  const taken = new Set((file.Data.EmbeddedFiles ?? []).map((f: Json) => String(f.FileName?.$value ?? f.FileName).toLowerCase()));
  let n = taken.size + 1;
  while (taken.has(`${stem}_part${n}.particle`)) n++;
  const to = `${stem}_part${n}.particle`;

  // The system without the emitters that were not asked for, so none of theirs come along.
  const { Content, FileName, ...rest } = embedded;
  const slim = 'Data' in Content ? { ...Content, Data: { ...Content.Data, emitters } } : { ...Content, emitters };
  (file.Data.EmbeddedFiles ??= []).push({ ...JSON.parse(print(rest)), FileName: { $type: 'ResourcePath', $storage: 'string', $value: to }, Content: piece(slim, other, file) });
  const item = piece(event, other, file);
  Object.assign(item.Data, { ruid: ruid(), timeBegin: at });
  item.Data.particleSystem.DepotPath = { $type: 'ResourcePath', $storage: 'string', $value: to };
  keepingLength(file, () => { fit(root, item.Data, item.Data.timeDuration, emitters.map(other).some((e) => e?.emitterLoops === 0)); onTimeline(file, item); });
  const r = handles(file);
  const added = particleSystems(file, r).length - 1;
  if (o.name) for (const e of particleSystems(file, r)[added].system.emitters.map(r)) if (emitters.length === 1) e.editorName = o.name;
  return added;
}

/** Adds a light, after one of another effect's, in a colour. */
export function addLight(file: Json, from: Json, rgb: [number, number, number], o: { at?: number } = {}): void {
  const root = rootOf(file);
  const other = handles(from);
  const light = must(rootOf(from).events.find((h: Json) => other(h)?.$type === 'effectTrackItemPointLight'), 'That effect has no light to go by.');
  const item = piece(light, other, file) as Json;
  Object.assign(item.Data, { ruid: ruid(), timeBegin: startAt(root, o.at ?? 0) });
  Object.assign(item.Data.color, { Red: rgb[0], Green: rgb[1], Blue: rgb[2] });
  keepingLength(file, () => { fit(root, item.Data, item.Data.timeDuration, !!loopOf(rootOf(from))); onTimeline(file, item); });
}

/** Takes an item off the timeline, and its track when nothing else is on it, in groups of tracks too. */
function takeOff(file: Json, event: Json): void {
  const root = rootOf(file);
  const r = handles(file);
  const id = String(event.HandleId ?? event.HandleRefId);
  root.events = root.events.filter((h: Json) => h !== event);
  const gone: Json[] = [event];
  const clear = (group: Json | undefined): void => {
    for (const t of [...(group?.tracks ?? [])]) {
      const track = r(t);
      if (!track) continue;
      if (Array.isArray(track.tracks)) { clear(track); continue; } // a group inside the group
      if (!track.items?.some((h: Json) => String(h.HandleId ?? h.HandleRefId) === id)) continue;
      track.items = track.items.filter((h: Json) => String(h.HandleId ?? h.HandleRefId) !== id);
      if (!track.items.length) { group!.tracks = group!.tracks.filter((x: Json) => x !== t); gone.push(t); }
    }
  };
  clear(r(root.trackRoot));
  rehome(file, gone);
}

/** Takes away an emitter, by its place among all the file's. Its particle system goes with its last one. */
export function removeEmitter(file: Json, at: number): string {
  const r = handles(file);
  const all = particleSystems(file, r).flatMap(({ system }, s) => (system.emitters ?? []).map((h: Json, i: number) => ({ h, s, i })));
  const one = must(all[at], `It has no emitter ${at + 1}: it has ${all.length}.`);
  const name = r(one.h)?.editorName || `emitter ${at + 1}`;
  if (all.length === 1 && !rootOf(file).events.some((h: Json) => { const x = r(h); return x && x.$type !== 'effectTrackItemLoopMarker' && x.$type !== 'effectTrackItemParticles'; })) throw new Error('It is the only part of this effect. Remove the effect from the Desk instead.');
  const { name: file_, system, embedded, event } = systemAt(file, r, one.s);
  if (system.emitters.length > 1) {
    system.emitters = system.emitters.filter((h: Json) => h !== one.h);
    rehome(file, one.h);
    return name;
  }
  file.Data.EmbeddedFiles = file.Data.EmbeddedFiles.filter((f: Json) => f !== embedded);
  rehome(file, embedded);
  // Every item that plays it: an effect may play one system more than once.
  const plays = (h: Json) => { const x = handles(file)(h); return x?.$type === 'effectTrackItemParticles' && x.particleSystem?.DepotPath?.$value === file_; };
  if (event) keepingLength(file, () => { for (let h = rootOf(file).events.find(plays); h; h = rootOf(file).events.find(plays)) takeOff(file, h); });
  return name;
}

/** Takes away something that is on the timeline and is not particles, such as a light, by its place in the file's list. */
export function removeItem(file: Json, at: number): void {
  const root = rootOf(file);
  const event = must(root.events[at], 'It is not on the timeline any more.');
  const type = handles(file)(event)?.$type;
  if (type === 'effectTrackItemLoopMarker') throw new Error('That is what makes the effect loop.');
  if (type === 'effectTrackItemParticles') throw new Error('Particles are taken away by their emitters.');
  const r = handles(file);
  if (!root.events.some((h: Json) => h !== event && r(h) && r(h)!.$type !== 'effectTrackItemLoopMarker')) throw new Error('It is the only part of this effect. Remove the effect from the Desk instead.');
  keepingLength(file, () => takeOff(file, event));
}

/**
 * Moves something on the timeline to another start. Particles that share a system start together: where an effect plays
 * one system more than once, each play moves by as much. A part keeps its length; one that runs to the end of the loop
 * still does. In a loop, a part must end by the time it starts over, or it is not moved at all.
 */
export function setStart(file: Json, at: number, start: number): void {
  const root = rootOf(file);
  const r = handles(file);
  const item = must(r(must(root.events[at], 'It is not on the timeline any more.')), 'It is not on the timeline any more.');
  if (item.$type === 'effectTrackItemLoopMarker') throw new Error('That is what makes the effect loop.');
  const loop = loopOf(root);
  const was = Number(item.timeBegin ?? 0);
  const delta = startAt(root, start) - was;
  const system = item.$type === 'effectTrackItemParticles' ? item.particleSystem?.DepotPath?.$value : undefined;
  const all: Json[] = system === undefined ? [item] : root.events.map(r).filter((x: Json | undefined) => x?.$type === 'effectTrackItemParticles' && x.particleSystem?.DepotPath?.$value === system);
  // A part that runs to the end of the loop, or past it, keeps ending there; any other must end by then.
  const plays = all.map((x) => {
    const begin = Number(x.timeBegin ?? 0);
    const lasts = Number(x.timeDuration ?? 0);
    return { x, begin, lasts, toTheEnd: !!loop && begin + lasts >= loop.endTime - 0.001 };
  });
  // How far they can all go, as a start of the part that was asked for: so a refusal says what would do.
  const earliest = was - Math.min(...plays.map((p) => p.begin));
  const latest = was + Math.min(120 - Math.max(...plays.map((p) => p.begin)), ...plays.map((p) => (loop ? (p.toTheEnd ? loop.endTime - 0.05 : Math.min(loop.endTime - 0.05, Math.max(loop.endTime - SHY, p.begin + p.lasts) - p.lasts)) - p.begin : Infinity)));
  const to = round(was + delta);
  if (to < earliest - 0.0001 || to > latest + 0.0001) {
    if (latest < earliest) throw new Error('It cannot be moved: it lasts as long as the effect, or longer.');
    throw new Error(`It can start from ${round(Math.max(0, earliest))} to ${round(latest)} s in${loop ? `, so that it ends by the time this effect starts over, every ${round(loop.endTime)} s` : ''}${all.length > 1 ? ', with the other times this effect plays these parts' : ''}.`);
  }
  // Every move worked out and checked first, so either all of them happen or none.
  const moves = plays.map((p) => { const begin = round(p.begin + delta); return { x: p.x, begin, lasts: p.toTheEnd ? round(loop!.endTime - begin) : p.lasts }; });
  keepingLength(file, () => { for (const m of moves) { m.x.timeBegin = m.begin; m.x.timeDuration = m.lasts; } });
}
