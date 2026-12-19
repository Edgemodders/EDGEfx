// The page that gives an emitter another picture sheet (media/picture.js plays the one picked). Pure (no VS Code).
import type { Play } from '../particles/sheet.ts';
import type { SheetUse } from './catalog.ts';
import type { EmitterInfo } from './describe.ts';
import { esc } from './html.ts';

const nameOf = (p: string) => p.split('\\').pop()!.replace(/\.xbm$/i, '');

export interface Picked { path: string; columns: number; rows: number }

export function picturePage(effect: string, e: EmitterInfo, sheets: SheetUse[]): string {
  const now = e.picture!;
  const play: Play | undefined = e.play;
  const all = now.columns * now.rows;
  const number = play?.how === 'life' ? play.pictures : play?.how === 'speed' ? play.aSecond : all;
  const how = (v: string, text: string) => `<option value="${v}"${play?.how === v ? ' selected' : ''}>${text}</option>`;
  const fire = now.role === 'FireScatterAlpha';
  return `<main class="picture">
<header><div><p class="kind">${esc(effect)}</p><h1>The picture of ${esc(e.name)}</h1></div></header>
<div class="top"><section class="picked" data-path="${esc(now.path)}" data-columns="${now.columns}" data-rows="${now.rows}">
<canvas width="256" height="256" role="img" aria-label="The sheet, played"></canvas>
<div class="side"><p class="which"></p>
<div class="grid"><label>Columns<input type="number" name="columns" min="1" max="64" value="${now.columns}"></label><label>Rows<input type="number" name="rows" min="1" max="64" value="${now.rows}"></label></div>
${play ? `<label>Plays <select name="how">${how('life', 'over its life')}${how('speed', 'so many a second')}${how('one', 'one picture, at random')}</select></label><label class="number"><span></span><input type="number" name="number" min="0.1" step="any" value="${number}"></label>` : '<p class="none">This emitter plays no pictures one after another, and EDGEfx cannot add that yet. It shows the first one.</p>'}
</div></section>
<nav><button data-picture="play" class="main">Save and Play</button><button data-picture="save">Save</button><button data-picture="own">Use an Image of Your Own...</button></nav>
<p class="said" role="status"></p></div>
${fire ? "<p class=\"none\">This material takes its colour from heat, so it reads a sheet's brightness and shape, not its colours. An image of your own is turned into that. Its colour is changed with Colour... on the effect's page.</p>" : ''}
<h2>Sheets of the game that fit</h2>
<label class="find">Find <input type="text" name="find" spellcheck="false" placeholder="smoke, sparks, 8x8"></label>
<div class="gallery">${sheets.map((s) => `<button class="card" data-sheet="${esc(s.path)}" data-columns="${s.columns}" data-rows="${s.rows}" data-words="${esc(`${nameOf(s.path)} ${s.columns}x${s.rows} ${s.kind}`.toLowerCase())}" title="${esc(s.path)}"><img alt="" data-picture="${esc(s.path)}"><span>${esc(nameOf(s.path))}</span><small>${s.columns * s.rows > 1 ? `${s.columns} by ${s.rows}` : 'One picture'} · ${s.uses === 1 ? 'one emitter' : `${s.uses} emitters`}</small></button>`).join('')}</div>
${sheets.length ? '' : '<p class="none">No other sheet of the game is read the way this material reads its own.</p>'}
</main>`;
}
