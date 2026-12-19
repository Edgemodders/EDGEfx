// A picture sheet from words: what is asked of the image service, and what is done with the picture that comes back.
// The whole sheet is one picture of 8 by 8 frames, the way that won the trial (docs/testing.md, "A sheet from words,
// the trial"). The picture is drawn by EDGEmat's core with the modder's own key, which is only ever passed through.
// Each one is kept, as it came and made ready, since it was paid for. No VS Code imports.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { generateImage, listModels } from '@edgemodders/edgemat-core';
import { COLOURS } from '../effects/colours.ts';
import { type Picture, readPng, writePng } from './png.ts';

/** The service, as REDcode's keys know it, and the model the trial's sheets were made with. */
export const SERVICE = 'openai';
const MODEL = 'gpt-image-2.6-sunburst';

export type Kind = 'sheet' | 'one';
/** What each costs, in US$: worked out from the tokens the trial's pictures used, on 2026-12-19. Near, not exact. */
export const PRICES: Record<Kind, number> = { sheet: 0.11, one: 0.05 };
export const price = (kind: Kind): string => `about $${PRICES[kind].toFixed(2)}`;
export const SIDE: Record<Kind, number> = { sheet: 8, one: 1 };

const BLACK = 'Pure black background (#000000) everywhere else. Drawn in white and grey only, whatever colours are named: its colour is added later. No text, no numbers, no borders, no grid lines, no frame.';

/** What the service is asked. */
export function promptFor(kind: Kind, words: string): string {
  const what = words.trim().replace(/\s+/g, ' ').replace(/[.,;]+$/, '');
  return kind === 'one'
    ? `Game particle texture: ${what}. It is centred and fills about two thirds of the square picture, with room all round it. ${BLACK}`
    : `A sprite sheet for a game particle effect: exactly 64 frames of one animation in an 8 by 8 grid of equal square cells, read left to right, then top to bottom. Each cell shows ${what}, always the same one, seen from the same camera, centred in its cell and well inside it, never touching the cell's edge. It starts small in the first cell, grows and moves over the middle cells the way the real thing would, and fades out until almost nothing is left in the last cell. With 64 frames, each changes only very slightly from the one before, like consecutive frames of slow-motion footage. ${BLACK}`;
}

/**
 * The picture made ready as a sheet: brightness is its colour and its shape, the near-black becomes clear, and every
 * frame fades out towards the edge of its cell, so nothing is cut off there.
 */
export function ready(p: Picture, side: number): Picture {
  const { width: w, height: h } = p;
  const [tw, th] = [w / side, h / side];
  const FLOOR = 0.02;
  const v = new Float32Array(w * h);
  let top = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    const light = ((0.2126 * p.data[o] + 0.7152 * p.data[o + 1] + 0.0722 * p.data[o + 2]) / 255) * (p.data[o + 3] / 255);
    const [a, b] = [(((x % tw) + 0.5) / tw) * 2 - 1, (((y % th) + 0.5) / th) * 2 - 1];
    const r = (a ** 4 + b ** 4) ** 0.25 / 2 + Math.hypot(a, b) / 2; // between a square and a circle
    const t = Math.min(1, Math.max(0, (0.98 - r) / 0.33));
    const left = (Math.max(0, light - FLOOR) / (1 - FLOOR)) * t * t * (3 - 2 * t);
    v[y * w + x] = left;
    if (left > top) top = left;
  }
  if (top < 0.05) throw new Error('The picture that came back is empty. Try other words.');
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < v.length; i++) {
    const a = v[i] / top;
    const c = a > 0 ? Math.round(255 * Math.min(1, 0.35 + a)) : 0;
    data.set([c, c, c, Math.round(255 * a)], i * 4);
  }
  return { width: w, height: h, data };
}

/** Where the pictures made from words are kept. */
export const madeRoot = (): string => process.env.EDGEFX_MADE ?? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'EDGEfx', 'made');

/** A picture made from words: the sheet, ready to use, and what it was asked with. */
export interface Made { file: string; words: string; kind: Kind; date: string }

/** Those kept, the newest first. */
export function madeBefore(root = madeRoot()): Made[] {
  let names: string[] = [];
  try { names = fs.readdirSync(root); } catch { return []; }
  return names.filter((n) => n.endsWith('.json')).flatMap((n): Made[] => {
    try {
      const { words, kind, date } = JSON.parse(fs.readFileSync(path.join(root, n), 'utf8'));
      const file = path.join(root, n.replace(/\.json$/, `_${SIDE[kind as Kind]}x${SIDE[kind as Kind]}.png`));
      return fs.existsSync(file) ? [{ file, words: String(words), kind, date: String(date) }] : [];
    } catch { return []; }
  }).sort((a, b) => b.date.localeCompare(a.date));
}

/** A test may stand in for the service, on this PC only: the key must not go anywhere else. */
const standIn = (): string | undefined => { const b = process.env.EDGEFX_IMAGES; return b && /^http:\/\/127\.0\.0\.1:\d+$/.test(b) ? b : undefined; };

/** Has a picture drawn from words, keeps it, and makes it ready. This is what costs money: once per call. */
export async function draw(kind: Kind, words: string, key: string, root = madeRoot()): Promise<Made> {
  if (!words.trim()) throw new Error('Describe it first.');
  const base = standIn();
  const models = await listModels(SERVICE, { key, base, timeoutMs: 30_000 });
  const model = (models.find((m) => m.id === MODEL) ?? models.find((m) => !/mini|lite/i.test(m.id)) ?? models[0])?.id;
  if (!model) throw new Error('This OpenAI key may not draw pictures: it lists no image models.');
  const image = await generateImage(SERVICE, model, promptFor(kind, words), { key, base, timeoutMs: 240_000, ...(kind === 'sheet' ? { quality: 'high', size: 2048 } : { quality: 'medium', size: 1024 }) });
  // Kept before anything is done with it: it is paid for.
  fs.mkdirSync(root, { recursive: true });
  const date = new Date().toISOString();
  const stem = path.join(root, `${nameFrom(words).toLowerCase().replace(/[^a-z0-9]+/g, '_')}-${date.replace(/\D/g, '').slice(0, 17)}`);
  fs.writeFileSync(`${stem}_as_it_came.png`, image.bytes);
  const file = `${stem}_${SIDE[kind]}x${SIDE[kind]}.png`;
  fs.writeFileSync(file, writePng(ready(readPng(image.bytes), SIDE[kind])));
  fs.writeFileSync(`${stem}.json`, `${JSON.stringify({ words: words.trim(), kind, date, model, ...(image.usage ? { usage: image.usage } : {}) }, null, 2)}\n`);
  return { file, words: words.trim(), kind, date };
}

const SMALL = new Set('a an the of with and or in on at to from that which its it is are by into out over under as for some very like up down then'.split(' '));

/** A name for what some words describe: its first words that say something. */
export function nameFrom(words: string): string {
  const told = words.replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/[\s-]+/).filter((w) => w && !SMALL.has(w.toLowerCase())).slice(0, 4);
  const name = told.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ').slice(0, 40).trim();
  return /[a-z0-9]/i.test(name) ? name : 'New Effect';
}

const HUES: [RegExp, string][] = [
  ...Object.keys(COLOURS).map((c): [RegExp, string] => [new RegExp(`\\b${c}(ish)?\\b`, 'i'), c]),
  [/\b(crimson|scarlet|blood)\b/i, 'red'], [/\b(gold|golden)\b/i, 'yellow'], [/\b(violet|indigo)\b/i, 'purple'], [/\b(magenta)\b/i, 'pink'],
  [/\b(teal|turquoise|aqua)\b/i, 'cyan'], [/\b(toxic|poison|acid|emerald)\b/i, 'green'], [/\b(icy|ice|frost|azure)\b/i, 'blue'], [/\b(amber)\b/i, 'orange'],
];
const MOVES: [RegExp, string][] = [
  [/\b(ris(es?|ing)|plume|column|steam(s|ing)?|billow(s|ing)? up|chimney|float(s|ing)? up|upwards?)\b/i, 'rising'],
  [/\b(many|swarm|shower|scatter(s|ed|ing)?|cloud of|dozens|lots of|flakes|petals|fireflies|specks|motes)\b/i, 'many'],
  [/\b(loop(s|ing)?|constant(ly)?|endless(ly)?|keeps?|steady|forever|burning|flicker(s|ing)?|swirl(s|ing)?|aura|portal)\b/i, 'steady'],
];

/** What the words say about how it plays and its colour, for the form to fill in by itself. */
export function readWords(words: string): { start?: string; colour?: string } {
  const first = (list: [RegExp, string][]) => list.map(([re, v]) => [words.search(re), v] as const).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0]?.[1];
  const [start, colour] = [MOVES.find(([re]) => re.test(words))?.[1], first(HUES)];
  return { ...(words.trim() ? { start: start ?? 'once' } : {}), ...(colour ? { colour } : {}) };
}
