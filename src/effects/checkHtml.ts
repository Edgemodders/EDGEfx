// The report of Check the Packed Copy as a page of EDGEfx's own: what differs, why, and what to do about it. The first
// one said "readable side" and "packed copy" and no more, and the owner's word on it was that a modder would not follow
// (2026-12-20). The same words as report() in src/particles/check.ts, which is what its Copy button copies. Pure (no
// VS Code), so the tests can read it.
import { type EmitterCheck, type FileCheck, VERDICT, inShort, sides } from '../particles/check.ts';
import { esc } from './html.ts';

const words = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

function emitter(x: EmitterCheck): string {
  const rows = x.notes.map(sides);
  return `<h2>${esc(x.name)}</h2>${x.verdict === 'differs' ? '' : `<p class="none">It ${words(VERDICT[x.verdict])}.</p>`}
${rows.some(Boolean) ? `<table class="check"><thead><tr><th>Setting</th><th>In the editor</th><th>In the game</th></tr></thead><tbody>${rows.map((r) => (r ? `<tr><td>${esc(r.setting)}</td><td>${esc(r.editor)}</td><td><b>${esc(r.game)}</b></td></tr>` : '')).join('')}</tbody></table>` : ''}
${rows.every(Boolean) ? '' : `<ul>${x.notes.map((n, i) => (rows[i] ? '' : `<li>${words(n)}</li>`)).join('')}</ul>`}`;
}

/** `own`: a file of the modder's, which Fix can change. */
export function checkPage(path: string, check: FileCheck, made: string, own = false): string {
  const e = check.emitters;
  const s = inShort(check, own);
  return `<main>
<header><div><p class="kind">Does the game play what the editor shows?</p><h1>${esc(path.split(/[\\/]/).pop()!)}</h1><p class="path"><code>${esc(path)}</code></p></div></header>
<p class="summary${s.bad ? ' bad' : ''}">${esc(s.sum)}</p>
<nav>${s.fix ? '<button class="main" data-do="fix" title="Writes the values in the editor into the copy the game plays, and saves this file">Fix</button>' : ''}<button data-do="copyReport">Copy the Report</button></nav>
<p class="said" role="status"></p>
${e.filter((x) => x.notes.length).map(emitter).join('')}
${s.why ? `<h2>Why</h2><p>${esc(s.why)}</p><h2>What to do</h2><ul>${s.todo.map((x) => `<li>${words(x)}</li>`).join('')}</ul>` : ''}
${e.length ? `<h2>Every emitter</h2><table class="check"><thead><tr><th>Emitter</th><th>Particle system</th><th>Format version</th><th>In the game it</th></tr></thead><tbody>${e.map((x) => `<tr${x.verdict === 'differs' ? ' class="bad"' : ''}><td>${esc(x.name)}</td><td>${esc(x.system)}</td><td>${esc(x.version ?? '')}</td><td>${words(VERDICT[x.verdict])}</td></tr>`).join('')}</tbody></table>` : ''}
${check.elsewhere.length ? `<h2>Not checked</h2><p>It plays particle systems from files of their own. Check those files too:</p><ul>${check.elsewhere.map((p) => `<li><code>${esc(p)}</code></li>`).join('')}</ul>` : ''}
<p class="none">Checked by ${esc(made)}.</p>
</main>`;
}
