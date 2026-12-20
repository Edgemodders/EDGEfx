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

/** Once something is out of the file, what others still point at inside it goes to the first that does. */
function rehome(file: Json, gone: unknown): void {
  const lost = new Map<string, any>();
  const gather = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    if (v.HandleId !== undefined && 'Data' in v) lost.set(String(v.HandleId), v.Data);
    for (const x of Object.values(v)) gather(x);
  };
  gather(gone);
  if (!lost.size) return;
  const walk = (v: any): void => {
    if (!v || typeof v !== 'object') return;
    const id = v.HandleRefId === undefined ? undefined : String(v.HandleRefId);
    if (id !== undefined && lost.has(id)) {
      delete v.HandleRefId;
      v.HandleId = id;
      v.Data = lost.get(id);
      lost.delete(id); // and what is inside it is walked below, so its own are found too
    }
    for (const x of Object.values(v)) walk(x);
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

/** How long something lasts on this timeline, from where it starts: to the end of the loop at most, and the effect grows to fit when it plays once. */
function fit(root: Json, item: Json, lasts: number, runsOn = false): void {
  const loop = loopOf(root);
  item.timeDuration = loop ? round(runsOn ? loop.endTime - item.timeBegin : Math.min(lasts, loop.endTime - item.timeBegin)) : lasts;
  if (!loop) root.length = Math.max(root.length, round(item.timeBegin + item.timeDuration));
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
  fit(root, item.Data, item.Data.timeDuration, emitters.map(other).some((e) => e?.emitterLoops === 0));
  onTimeline(file, item);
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
  fit(root, item.Data, item.Data.timeDuration, !!loopOf(rootOf(from)));
  onTimeline(file, item);
}

/** Takes an item off the timeline, and its track when nothing else is on it. */
function takeOff(file: Json, event: Json): void {
  const root = rootOf(file);
  const r = handles(file);
  const id = String(event.HandleId ?? event.HandleRefId);
  root.events = root.events.filter((h: Json) => h !== event);
  const group = r(root.trackRoot);
  const gone: Json[] = [event];
  for (const t of group?.tracks ?? []) {
    const track = r(t);
    if (!track?.items?.some((h: Json) => String(h.HandleId ?? h.HandleRefId) === id)) continue;
    track.items = track.items.filter((h: Json) => String(h.HandleId ?? h.HandleRefId) !== id);
    if (!track.items.length) { group.tracks = group.tracks.filter((x: Json) => x !== t); gone.push(t); }
  }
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
  if (event) for (let h = rootOf(file).events.find(plays); h; h = rootOf(file).events.find(plays)) takeOff(file, h);
  return name;
}

/** Takes away something that is on the timeline and is not particles, such as a light, by its place in the file's list. */
export function removeItem(file: Json, at: number): void {
  const root = rootOf(file);
  const event = must(root.events[at], 'It is not on the timeline any more.');
  const type = handles(file)(event)?.$type;
  if (type === 'effectTrackItemLoopMarker') throw new Error('That is what makes the effect loop.');
  if (type === 'effectTrackItemParticles') throw new Error('Particles are taken away by their emitters.');
  takeOff(file, event);
}

/** Moves something on the timeline to another start. Particles that share a system start together. */
export function setStart(file: Json, at: number, start: number): void {
  const root = rootOf(file);
  const item = must(handles(file)(must(root.events[at], 'It is not on the timeline any more.')), 'It is not on the timeline any more.');
  if (item.$type === 'effectTrackItemLoopMarker') throw new Error('That is what makes the effect loop.');
  const loop = loopOf(root);
  const toTheEnd = !!loop && Math.abs(item.timeBegin + item.timeDuration - loop.endTime) < 0.001;
  item.timeBegin = startAt(root, start);
  fit(root, item, item.timeDuration, toTheEnd);
}
