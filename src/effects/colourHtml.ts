// The colour wheel's HTML (media/colour.js draws it), for one effect and for a group. Pure (no VS Code).
import { COLOURS } from './colours.ts';
import type { EffectInfo } from './describe.ts';
import { esc } from './html.ts';

export const hexOf = (c: number[]) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')}`;

/** The wheel with its brightness, its number and the colours by name. */
const wheel = (was: boolean) => `<div class="pick"><canvas width="240" height="240" tabindex="0" role="img" aria-label="Colour wheel: arrow keys turn it and go in and out"></canvas>
<div class="side"><div class="two">${was ? '<span class="was" title="Now"></span>' : ''}<span class="now" title="New"></span></div>
<label>Brightness<input type="range" name="bright" min="0" max="100"></label><label>As a number<input type="text" name="hex" size="8" spellcheck="false"></label>
<div class="named">${Object.entries(COLOURS).map(([name, c]) => `<button data-hex="${hexOf(c)}" title="${name}" aria-label="${name}"></button>`).join('')}</div></div></div>`;

/** The box an effect's page opens, for the emitters whose colour can be changed. Nothing when none can. */
export function colourBox(info: EffectInfo): string {
  const all = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters);
  const can = all.map((e, at) => ({ e, at })).filter(({ e }) => e.paint);
  if (!can.length && !info.light) return '';
  const heat = can.filter(({ e }) => e.paint!.heat).length;
  const coloured = ({ e }: (typeof can)[number]) => Math.max(...e.paint!.rgb) - Math.min(...e.paint!.rgb) > 25;
  const start = (can.find(coloured) ?? can[0])?.e.paint!.rgb ?? info.light!;
  return `<dialog class="colour" data-start="${hexOf(start)}" aria-label="Choose a colour"><h2>Colour</h2>
${wheel(true)}
${all.length > 1 || info.light ? `<label>For <select name="only"><option value="all">${info.light ? 'Every part that has a colour, and the light' : 'Every part that has a colour'}</option>${info.light ? '<option value="light">Only the light</option>' : ''}${can.map(({ e, at }) => `<option value="${at}">${at + 1}  ${esc(e.name)}${e.paint!.heat ? ' (from heat)' : ''}</option>`).join('')}</select></label>` : ''}
${heat ? `<p class="none">${heat === can.length ? 'The colour here comes' : `For ${heat} of ${can.length} emitters the colour comes`} from heat, as with fire and sparks. The game turns it as near as it can to the one you choose; brightness and paleness stay its own.</p>` : ''}
${can.some(({ e }) => !e.paint!.heat) ? '<p class="none">Where a part has two colours, both turn together, so they stay as far apart as they were.</p>' : ''}
<nav><button data-pick="play" class="main">Save and Play</button><button data-pick="save">Save</button><button data-pick="cancel">Cancel</button></nav></dialog>`;
}

export interface GroupRow { key: string; name: string; detail: string; off?: boolean; result?: { ok: boolean; text: string } }

/** The page that gives a group one colour. `project` is the open project's name; `own`: they are the modder's, changed in place. */
export function groupPage(rows: GroupRow[], hex: string, own: boolean, project: string | undefined): string {
  const on = rows.filter((r) => !r.off).length;
  return `<main class="group"><header><div><p class="kind">${own ? 'Your own effects' : "The game's effects"}</p><h1>Recolour a group</h1></div></header>
<section class="colour" data-start="${esc(hex)}">${wheel(false)}
${own ? '<p class="none">Each is changed where it is.</p>' : `<label>Put them <select name="where">${project ? `<option value="project">in ${esc(project)}, in place of the game's own</option>` : ''}<option value="desk">on the Desk, as copies</option></select></label>
<p class="none">${project ? "In place of the game's own: with your mod installed, the game plays yours everywhere it played those." : "Open a project in REDcode to put them in place of the game's own."}</p>`}
<nav><button data-pick="group" class="main">Recolour <span class="count">${on}</span></button><button data-group="all">All</button><button data-group="none">None</button></nav></section>
<p class="said" role="status"></p>
<table class="check"><tbody>${rows.map((r) => `<tr data-key="${esc(r.key)}"><td><label><input type="checkbox"${r.off ? '' : ' checked'}> ${esc(r.name)}</label><small>${esc(r.detail)}</small></td><td class="result${r.result && !r.result.ok ? ' none' : ''}">${esc(r.result?.text ?? '')}</td></tr>`).join('')}</tbody></table>
</main>`;
}
