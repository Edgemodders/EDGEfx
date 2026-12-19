// The report of Check the Packed Copy as a page of EDGEfx's own. It was Markdown in VS Code's preview, which came
// up blank for the owner (2026-12-19). The same words as report() in src/particles/check.ts, which is what its
// Copy button copies. Pure (no VS Code), so the tests can read it.
import { type FileCheck, VERDICT } from '../particles/check.ts';
import { esc } from './pageHtml.ts';

const words = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

export function checkPage(path: string, check: FileCheck, made: string): string {
  const e = check.emitters;
  const count = (...v: string[]) => e.filter((x) => v.includes(x.verdict)).length;
  const bad = count('differs');
  const unsure = count('unsure', 'cannot');
  const sum = !e.length ? 'It has no emitters.'
    : bad ? `${bad} of ${e.length} emitters disagree with their packed copy. The game plays the packed copy, so for those it plays other values than the readable side shows.`
      : `${count('same', 'rounding')} of ${e.length} emitters agree with their packed copy.${unsure ? ` ${unsure} could not be told for sure: see below.` : ''}`;
  return `<main>
<header><div><p class="kind">Packed copy check</p><h1>${esc(path.split(/[\\/]/).pop()!)}</h1><p class="path"><code>${esc(path)}</code></p></div></header>
<p class="summary${bad ? ' bad' : ''}">${esc(sum)}</p>
<nav><button data-do="copyReport">Copy the Report</button></nav>
<p class="none">Each emitter keeps its settings twice: the readable modules that editors show, and a packed copy in its render data. The game plays the packed copy. A change made to the modules alone does not show in the game. Checked by ${esc(made)}.</p>
${e.length ? `<table class="check"><thead><tr><th>Emitter</th><th>Particle system</th><th>Version</th><th>Packed copy</th></tr></thead><tbody>${e.map((x) => `<tr${x.verdict === 'differs' ? ' class="bad"' : ''}><td>${esc(x.name)}</td><td>${esc(x.system)}</td><td>${esc(x.version ?? '')}</td><td>${words(VERDICT[x.verdict])}</td></tr>`).join('')}</tbody></table>` : ''}
${e.filter((x) => x.notes.length).map((x) => `<h2>${esc(x.name)}</h2><ul>${x.notes.map((n) => `<li>${words(n)}</li>`).join('')}</ul>`).join('')}
${check.elsewhere.length ? `<h2>Not checked</h2><p>It plays particle systems from files of their own. Check those files too:</p><ul>${check.elsewhere.map((p) => `<li><code>${esc(p)}</code></li>`).join('')}</ul>` : ''}
<p class="said" role="status"></p>
</main>`;
}
