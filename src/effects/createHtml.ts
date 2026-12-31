// The Create view's form (media/create.js keeps what is typed). Pure (no VS Code).
import { MOTIONS } from '../shatter/motion.ts';
import { SHAPES } from '../shatter/shape.ts';
import { STARTS } from '../work/create.ts';
import { price } from '../work/words.ts';
import { COLOURS } from './colours.ts';
import { esc } from './html.ts';

/** Shatter's start for a GLB of the modder's, beside its plain shapes. */
export const GLB_START = 'glb';

export function createForm(): string {
  const options = (game: boolean) => STARTS.filter((s) => !!s.path === game).map((s) => `<option value="${s.id}"${game ? ' data-game' : ''}>${esc(s.label)}</option>`).join('');
  const shapes = [...SHAPES.map((s) => `<option value="${s.id}" data-shatter>${esc(s.label)}</option>`), `<option value="${GLB_START}" data-shatter>A 3D file (GLB)...</option>`].join('');
  const motions = MOTIONS.map((m) => `<option value="${m.id}">${esc(m.label)}</option>`).join('');
  const colours = Object.keys(COLOURS).filter((c) => c !== 'white').map((c) => `<option value="${c}">${c[0].toUpperCase()}${c.slice(1)}</option>`).join('');
  return `<main id="create">
<label>Describe it<textarea name="words" rows="3" spellcheck="true" placeholder="a burst of blue magic with curling sparks"></textarea></label>
<label title="How it plays, or an effect of the game's to begin with">Start from<select name="start"><optgroup label="Plain, with one picture">${options(false)}</optgroup><optgroup label="A copy of the game's">${options(true)}</optgroup><optgroup label="Shatter: a shape breaks into burning pieces">${shapes}</optgroup></select></label>
<label>Colour<select name="colour"><option value="">As it is</option>${colours}</select></label>
<div class="two plain"><label>Metres across<input type="number" name="metres" min="0.01" max="50" step="0.1" value="1.5"></label>
<label title="How long each picture plays, from its start to its end">Seconds<input type="number" name="seconds" min="0.1" max="60" step="0.1" value="2"></label></div>
<div class="shatter" hidden><label title="How the pieces move once it plays">Motion<select name="motion">${motions}</select></label>
<div class="two"><label title="How fast a burst pushes the pieces out, in metres a second; a fall and a drift take less of it">Strength<input type="number" name="strength" min="0.1" max="50" step="0.5" value="3"></label>
<label title="How wide the shape is before it breaks">Metres across<input type="number" name="across" min="0.05" max="20" step="0.1" value="1"></label></div>
<label title="How long each piece lives, burning, before it is gone">Seconds<input type="number" name="life" min="0.5" max="30" step="0.5" value="4"></label>
<p class="note">Each triangle of the shape is a piece, up to 90. A 3D file is asked for when you press Create or Generate.</p></div>
<label>Name<input type="text" name="name" spellcheck="false" placeholder="picked for you"></label>
<p class="note" data-note="game" hidden>It comes with the game's pictures. Once it is on your Desk, <b>Picture...</b> and then <b>From Words...</b> draws a new one for any part of it.</p>
<div class="notice" hidden><p></p><button data-create="key"></button></div>
<nav><button class="main" data-create="words" title="Costs ${price('sheet')} each press, on your own OpenAI key. Draws the picture from your words, then opens the effect">Generate</button>
<button data-create="new" title="Free. Makes the effect without drawing a picture: a plain one gets a puff of the game's smoke, a copy of the game's keeps its own">Create</button></nav>
</main>`;
}
