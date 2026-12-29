// The effect page's HTML, pure (no VS Code), so the tests can read it. Everything drawn is SVG with
// plain attributes: the page's security policy allows no style in the HTML itself.
import { colourBox } from './colourHtml.ts';
import { esc } from './html.ts';
import type { Entry } from './catalog.ts';
import { type EffectInfo, type EmitterInfo, type TimelineItem, num, seconds } from './describe.ts';

const W = 1000; // the drawings' own width; they scale with the page

/** The steps of a time scale: round numbers, five to ten of them. */
export function ticks(length: number): number[] {
  if (!(length > 0)) return [0];
  const size = 10 ** Math.floor(Math.log10(length));
  const step = [0.1, 0.2, 0.5, 1, 2].map((s) => s * size).find((s) => length / s <= 10)!;
  return Array.from({ length: Math.floor(length / step + 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(6)));
}

/** Where something starts, to type another. */
const startAt = (at: number, start: number, what: string, ruid?: string, system?: string) => `<label class="start" title="When ${esc(what)} start${what === 'it' ? 's' : ''}, in seconds from the beginning of the effect">${what === 'it' ? 'Starts' : 'Start'} at <input type="number" data-begins="${at}"${ruid !== undefined ? ` data-ruid="${esc(ruid)}"` : ''}${system !== undefined ? ` data-system="${esc(system)}"` : ''} min="0" max="120" step="0.1" value="${Number(start.toFixed(3))}"> s</label>`;

function timeline(info: EffectInfo, own: boolean): string {
  if (!info.timeline.length) return '<p class="none">The timeline is empty.</p>';
  const length = Math.max(info.length, ...info.timeline.map((x) => x.from + x.length)) || 1;
  const x = (t: number) => Number(((t / length) * W).toFixed(1));
  const row = (item: TimelineItem) => `<tr><th scope="row"><span class="dot ${item.kind}"></span>${esc(item.label)}<small>${esc(item.detail)}</small></th><td><svg viewBox="0 0 ${W} 22" preserveAspectRatio="none" role="img" aria-label="${esc(`from ${seconds(item.from)} for ${seconds(item.length)}`)}"><title>${esc(`From ${seconds(item.from)}, for ${seconds(item.length)}`)}</title>${ticks(length).map((t) => `<line class="tick" x1="${x(t)}" x2="${x(t)}" y1="0" y2="22"/>`).join('')}<rect class="bar ${item.kind}" x="${x(item.from)}" y="3" width="${Math.max(4, x(item.length))}" height="16"/></svg>${own && item.kind !== 'particles' ? `<span class="item">${startAt(item.at, item.from, 'it', item.ruid)}<button data-do="removeItem" data-item="${item.at}"${item.ruid !== undefined ? ` data-ruid="${esc(item.ruid)}"` : ''} data-name="${esc(item.label)}" title="Takes it out of this effect, after asking">Remove</button></span>` : ''}</td></tr>`;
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

function emitter(e: EmitterInfo, i: number, system: number, solo: boolean, picture?: number, start = ''): string {
  return `<article class="emitter"${e.picture ? ' data-has-picture' : ''}><div class="words"><h3><span class="n">${i + 1}</span><span class="name">${esc(e.name)}</span>${solo ? `<button class="solo" data-do="solo" data-system="${system}" data-emitter="${i}" title="Plays this part alone in the game, with the others making no particles; the effect's lights and sounds still play. Nothing in the effect is changed">Play This</button>` : ''}${picture !== undefined && e.picture ? `<button class="solo" data-do="picture" data-at="${picture}" title="Another picture sheet for this emitter, from the game or an image of your own">Picture...</button>` : ''}${picture !== undefined ? `<button class="solo" data-do="removePart" data-at="${picture}" data-name="${esc(e.name)}" title="Takes this part out of the effect, after asking">Remove</button>` : ''}</h3>${start}<p>${e.sentences.map(esc).join(' ')}</p><dl>${colours(e)}${e.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>${e.curves.length ? `<div class="curves">${e.curves.map(curve).join('')}</div>` : ''}</div>${sheet(e)}</article>`;
}

/** The distances the page offers, in metres. */
export const DISTANCES = [2, 4, 8, 12, 20];

/** Where an effect plays: in front of V, or where V looks. */
export type Where = 'ahead' | 'look';

/** The page's body for an effect. One of the modder's own (`own`) plays through Try in Game. */
export function render(entry: Entry, info: EffectInfo, ahead: number, own = false, where: Where = 'ahead', gameTab = false): string {
  const solo = info.systems.reduce((n, s) => n + s.emitters.length, 0) > 1;
  let at = 0; // its place among the effect's own emitters, as a change counts them
  const emitters = info.systems.map((s, n) => {
    const starts = own && s.inside && s.at !== undefined ? s.emitters.length === 1 ? startAt(s.at, s.start ?? 0, 'it', s.ruid, s.name) : `<p class="together">These ${s.emitters.length} belong together. ${startAt(s.at, s.start ?? 0, 'they', s.ruid, s.name)}</p>` : '';
    const one = s.emitters.length === 1 ? starts : '';
    return `${info.systems.length > 1 ? `<h3 class="system">${esc(s.name)}</h3>` : ''}${one ? '' : starts}${s.emitters.map((e, i) => emitter(e, i, n, solo && s.inside, s.inside ? (own ? at++ : undefined) : undefined, one)).join('')}`;
  }).join('');
  const colours = own ? colourBox(info) : '';
  return `<main>
<header><div><p class="kind">${esc(entry.kind)} · ${esc(entry.place)}</p><h1>${esc(entry.name)}</h1><p class="path"><code>${esc(entry.path)}</code></p></div>
<div class="play"><button data-do="play" class="main" title="Plays the effect in the running game, until you press Stop">Play Live</button><button data-do="stop">Stop</button>${`<button data-do="gameTab"${gameTab ? '' : ' hidden'} title="Runs the game in a tab beside this page, so you see the effect without leaving VS Code">Game Tab</button>`}<label>Where <select data-where><option value="ahead"${where === 'ahead' ? ' selected' : ''}>In front of V</option><option value="look"${where === 'look' ? ' selected' : ''}>Where V looks</option></select></label><label>Metres ahead of V <select data-ahead>${[...new Set([...DISTANCES, ahead])].sort((a, b) => a - b).map((d) => `<option${d === ahead ? ' selected' : ''}>${d}</option>`).join('')}</select></label>${own ? '<p class="none">A copy of your own: Play puts it in the game first, in EDGEfx\'s own archive.</p>' : ''}<p class="said" role="status"></p></div></header>
<p class="summary">${esc(info.summary)}</p>
<nav>${own ? '<button data-do="change" class="main">Change...</button>' + (colours ? '<button data-do="colour">Colour...</button>' : '') : '<button data-do="clone" title="Puts a copy of the whole effect, every emitter, on your Desk, to change">Clone to the Desk</button>'}<button data-do="check">Check the Packed Copy</button><button data-do="copy">Copy the Path</button><button data-do="open">Open in REDcode</button></nav>
<h2>Timeline</h2>${timeline(info, own)}
<h2>Parts</h2>${own ? '<nav class="parts"><button class="main" data-do="addPart" title="Adds another part: plain, from words, or one part of any of the game\'s effects">Add Part...</button><button data-do="addLight" title="Adds a light in a colour you pick">Add Light...</button></nav>' : ''}${emitters.includes('data-do="solo"') ? '<p class="none">Each part makes its own particles. <b>Play This</b> plays that part alone in the game, so you can see what it adds; the effect\'s lights and sounds still play with it. It changes nothing in the effect or on your Desk.</p>' : ''}${emitters.includes('data-picture') ? '<p class="none">The pictures are shown as the game stores them. For most materials they are data, such as where the fire is and how thick, so their colours are not the ones in the game.</p>' : ''}${emitters || `<p class="none">${info.elsewhere.length ? 'Its particles are in files EDGEfx could not read.' : 'This effect has no particles.'}</p>`}
${info.elsewhere.length ? `<p class="none">Not read: ${info.elsewhere.map((p) => `<code>${esc(p)}</code>`).join(', ')}</p>` : ''}
${colours}</main>`;
}
