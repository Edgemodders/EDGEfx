// The effect page's HTML, pure (no VS Code), so the tests can read it. Everything drawn is SVG with
// plain attributes: the page's security policy allows no style in the HTML itself.
import { COLOURS } from './colours.ts';
import type { Entry } from './catalog.ts';
import { type EffectInfo, type EmitterInfo, type TimelineItem, num, seconds } from './describe.ts';

export const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const W = 1000; // the drawings' own width; they scale with the page

/** The steps of a time scale: round numbers, five to ten of them. */
export function ticks(length: number): number[] {
  if (!(length > 0)) return [0];
  const size = 10 ** Math.floor(Math.log10(length));
  const step = [0.1, 0.2, 0.5, 1, 2].map((s) => s * size).find((s) => length / s <= 10)!;
  return Array.from({ length: Math.floor(length / step + 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(6)));
}

function timeline(info: EffectInfo): string {
  if (!info.timeline.length) return '<p class="none">The timeline is empty.</p>';
  const length = Math.max(info.length, ...info.timeline.map((x) => x.from + x.length)) || 1;
  const x = (t: number) => Number(((t / length) * W).toFixed(1));
  const row = (item: TimelineItem) => `<tr><th scope="row"><span class="dot ${item.kind}"></span>${esc(item.label)}<small>${esc(item.detail)}</small></th><td><svg viewBox="0 0 ${W} 22" preserveAspectRatio="none" role="img" aria-label="${esc(`from ${seconds(item.from)} for ${seconds(item.length)}`)}"><title>${esc(`From ${seconds(item.from)}, for ${seconds(item.length)}`)}</title>${ticks(length).map((t) => `<line class="tick" x1="${x(t)}" x2="${x(t)}" y1="0" y2="22"/>`).join('')}<rect class="bar ${item.kind}" x="${x(item.from)}" y="3" width="${Math.max(4, x(item.length))}" height="16"/></svg></td></tr>`;
  const scale = ticks(length);
  return `<table class="timeline"><tbody>${info.timeline.map(row).join('')}</tbody><tfoot><tr><th></th><td><svg viewBox="0 0 ${W} 24" role="img" aria-label="Seconds">${scale.map((t, i) => `<text x="${x(t)}" y="18" text-anchor="${i === 0 ? 'start' : x(t) > W - 20 ? 'end' : 'middle'}">${esc(num(t))}${i === scale.length - 1 ? ' s' : ''}</text>`).join('')}</svg></td></tr></tfoot></table>`;
}

const curve = (c: EmitterInfo['curves'][number]) => `<figure class="curve"><svg viewBox="-2 -2 104 44" role="img" aria-label="${esc(c.label)}"><polyline points="${c.points.map((p, i) => `${((i / Math.max(1, c.points.length - 1)) * 100).toFixed(1)},${(40 - p * 40).toFixed(1)}`).join(' ')}"/></svg><figcaption>${esc(c.label)}</figcaption></figure>`;

function sheet(e: EmitterInfo): string {
  const p = e.picture;
  if (!p) return '';
  const lines = [...Array.from({ length: p.columns - 1 }, (_, i) => `<line x1="${((i + 1) / p.columns) * 100}" x2="${((i + 1) / p.columns) * 100}" y1="0" y2="100"/>`), ...Array.from({ length: p.rows - 1 }, (_, i) => `<line y1="${((i + 1) / p.rows) * 100}" y2="${((i + 1) / p.rows) * 100}" x1="0" x2="100"/>`)].join('');
  const grid = p.columns * p.rows > 1;
  return `<figure class="sheet"><div class="frame"><img data-picture="${esc(p.path)}" alt="${esc(`The picture ${p.path.split('\\').pop()}`)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg></div><figcaption>${grid ? `${p.columns} by ${p.rows} pictures` : 'One picture'}</figcaption></figure>`;
}

const colours = (e: EmitterInfo) => (e.colours.length ? `<div><dt>Colour, in the setting</dt><dd>${e.colours.map((c) => `<svg class="swatch" viewBox="0 0 14 14" role="img" aria-label="${c.join(', ')}"><rect width="14" height="14" fill="rgb(${c.join(',')})"/></svg>`).join('<span class="to">to</span>')}</dd></div>` : '');

function emitter(e: EmitterInfo, i: number, system: number, solo: boolean): string {
  return `<article class="emitter"${e.picture ? ' data-has-picture' : ''}><div class="words"><h3><span class="n">${i + 1}</span>${esc(e.name)}${solo ? `<button class="solo" data-do="solo" data-system="${system}" data-emitter="${i}" title="Plays this emitter alone in the game, with the others making no particles. Nothing in the effect is changed">Play Only This</button>` : ''}</h3><p>${e.sentences.map(esc).join(' ')}</p><dl>${colours(e)}${e.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>${e.curves.length ? `<div class="curves">${e.curves.map(curve).join('')}</div>` : ''}</div>${sheet(e)}</article>`;
}

/** The colour wheel (media/colour.js), for the emitters whose colour can be changed. */
function colourBox(info: EffectInfo): string {
  const all = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters);
  const can = all.map((e, at) => ({ e, at })).filter(({ e }) => e.paint);
  if (!can.length && !info.light) return '';
  const hex = (c: number[]) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`;
  const heat = can.filter(({ e }) => e.paint!.heat).length;
  const coloured = ({ e }: (typeof can)[number]) => Math.max(...e.paint!.rgb) - Math.min(...e.paint!.rgb) > 25;
  const start = (can.find(coloured) ?? can[0])?.e.paint!.rgb ?? info.light!;
  return `<dialog class="colour" data-start="${hex(start)}" aria-label="Choose a colour"><h2>Colour</h2>
<div class="pick"><canvas width="240" height="240" tabindex="0" role="img" aria-label="Colour wheel: arrow keys turn it and go in and out"></canvas>
<div class="side"><div class="two"><span class="was" title="Now"></span><span class="now" title="New"></span></div>
<label>Brightness<input type="range" name="bright" min="0" max="100"></label><label>As a number<input type="text" name="hex" size="8" spellcheck="false"></label>
<div class="named">${Object.entries(COLOURS).map(([name, c]) => `<button data-hex="${hex(c)}" title="${name}" aria-label="${name}"></button>`).join('')}</div></div></div>
${all.length > 1 || info.light ? `<label>For <select name="only"><option value="all">${info.light ? 'Every part that has a colour, and the light' : 'Every part that has a colour'}</option>${info.light ? '<option value="light">Only the light</option>' : ''}${can.map(({ e, at }) => `<option value="${at}">${at + 1}  ${esc(e.name)}${e.paint!.heat ? ' (from heat)' : ''}</option>`).join('')}</select></label>` : ''}
${heat ? `<p class="none">${heat === can.length ? 'The colour here comes' : `For ${heat} of ${can.length} emitters the colour comes`} from heat, as with fire and sparks. The game turns it as near as it can to the one you choose; brightness and paleness stay its own.</p>` : ''}
${can.some(({ e }) => !e.paint!.heat) ? '<p class="none">Where a part has two colours, both turn together, so they stay as far apart as they were.</p>' : ''}
<nav><button data-pick="play" class="main">Save and Play</button><button data-pick="save">Save</button><button data-pick="cancel">Cancel</button></nav></dialog>`;
}

/** The distances the page offers, in metres. */
export const DISTANCES = [2, 4, 8, 12, 20];

/** Where an effect plays: in front of V, or where V looks. */
export type Where = 'ahead' | 'look';

/** The page's body for an effect. One of the modder's own (`own`) plays through Try in Game. */
export function render(entry: Entry, info: EffectInfo, ahead: number, own = false, where: Where = 'ahead'): string {
  const solo = info.systems.reduce((n, s) => n + s.emitters.length, 0) > 1;
  const emitters = info.systems.map((s, n) => `${info.systems.length > 1 ? `<h3 class="system">${esc(s.name)}</h3>` : ''}${s.emitters.map((e, i) => emitter(e, i, n, solo && s.inside)).join('')}`).join('');
  const colours = own ? colourBox(info) : '';
  return `<main>
<header><div><p class="kind">${esc(entry.kind)} · ${esc(entry.place)}</p><h1>${esc(entry.name)}</h1><p class="path"><code>${esc(entry.path)}</code></p></div>
<div class="play"><button data-do="play" class="main">Play in the Game</button><button data-do="stop">Stop</button><label>Where <select data-where><option value="ahead"${where === 'ahead' ? ' selected' : ''}>In front of V</option><option value="look"${where === 'look' ? ' selected' : ''}>Where V looks</option></select></label><label>Metres ahead of V <select data-ahead>${[...new Set([...DISTANCES, ahead])].sort((a, b) => a - b).map((d) => `<option${d === ahead ? ' selected' : ''}>${d}</option>`).join('')}</select></label>${own ? '<p class="none">A copy of your own: Play puts it in the game first, in EDGEfx\'s own archive.</p>' : ''}<p class="said" role="status"></p></div></header>
<p class="summary">${esc(info.summary)}</p>
<nav>${own ? '<button data-do="change" class="main">Change...</button>' + (colours ? '<button data-do="colour">Colour...</button>' : '') : '<button data-do="clone" title="Puts a copy of the whole effect, every emitter, on your Desk, to change">Clone to the Desk</button>'}<button data-do="check">Check the Packed Copy</button><button data-do="copy">Copy the Path</button><button data-do="open">Open in REDcode</button></nav>
<h2>Timeline</h2>${timeline(info)}
<h2>Emitters</h2>${emitters.includes('data-do="solo"') ? '<p class="none">Each emitter makes one part of the effect. <b>Play Only This</b> plays that part alone in the game, so you can see what it adds. It changes nothing in the effect or on your Desk.</p>' : ''}${emitters.includes('data-picture') ? '<p class="none">The pictures are shown as the game stores them. For most materials they are data, such as where the fire is and how thick, so their colours are not the ones in the game.</p>' : ''}${emitters || `<p class="none">${info.elsewhere.length ? 'Its particles are in files EDGEfx could not read.' : 'This effect has no particles.'}</p>`}
${info.elsewhere.length ? `<p class="none">Not read: ${info.elsewhere.map((p) => `<code>${esc(p)}</code>`).join(', ')}</p>` : ''}
${colours}</main>`;
}
