// The effect page's script: its buttons, what the game said, and the pictures as they are read.
const host = acquireVsCodeApi();

// A press always shows (media/buttons.css): the fill changes, a line says it is working until EDGEfx has
// answered, and the border blinks once. Clone and Change open a box of VS Code's own, which is their answer.
const ANSWERED = ['play', 'solo', 'stop', 'check', 'copy', 'open'];
const pressed = new Map(); // the presses EDGEfx has not answered yet
let presses = 0;
const SEEN = 350; // a quick answer would end the working line before it is seen
const brief = (button, name, ms) => { button.classList.remove(name); void button.offsetWidth; button.classList.add(name); setTimeout(() => button.classList.remove(name), ms); };
const players = () => document.querySelectorAll('[data-do="play"], [data-do="solo"]');

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-do]');
  if (!button || button.getAttribute('aria-busy') === 'true' || button.getAttribute('aria-disabled') === 'true') return;
  brief(button, 'hit', 160);
  const what = button.dataset.do;
  const id = ANSWERED.includes(what) ? ++presses : undefined;
  if (id) {
    pressed.set(id, { button, at: Date.now() });
    button.setAttribute('aria-busy', 'true');
    // One effect goes to the game at a time.
    if (what === 'play' || what === 'solo') for (const b of players()) if (b !== button) b.setAttribute('aria-disabled', 'true');
  }
  host.postMessage({
    do: what, id,
    ahead: Number(document.querySelector('[data-ahead]')?.value) || undefined,
    where: document.querySelector('[data-where]')?.value,
    ...(button.dataset.emitter !== undefined ? { system: Number(button.dataset.system), emitter: Number(button.dataset.emitter) } : {}),
  });
});

function answered(id) {
  const press = pressed.get(id);
  if (!press) return;
  pressed.delete(id);
  setTimeout(() => {
    press.button.removeAttribute('aria-busy');
    if (press.button.matches('[data-do="play"], [data-do="solo"]')) for (const b of players()) b.removeAttribute('aria-disabled');
    brief(press.button, 'done', 150);
  }, Math.max(0, SEEN - (Date.now() - press.at)));
}

window.addEventListener('message', ({ data }) => {
  if (data.said !== undefined) document.querySelector('.said').textContent = data.said;
  if (data.answered) answered(data.answered);
  if (data.playing !== undefined) {
    // The button of what plays stays lit, until it is stopped or another plays.
    const at = data.playing;
    for (const b of players()) b.classList.toggle('on', !!at && (at.keep ? b.dataset.do === 'solo' && Number(b.dataset.system) === at.keep.system && Number(b.dataset.emitter) === at.keep.emitter : b.dataset.do === 'play'));
  }
  if (data.picture) {
    for (const img of document.querySelectorAll('img[data-picture]')) if (img.dataset.picture === data.picture) { if (data.src) img.src = data.src; else img.alt = 'This picture could not be read'; }
  }
});
host.postMessage({ do: 'ready' });
