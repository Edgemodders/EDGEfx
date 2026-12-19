// The effect page's script: its buttons, what the game said, and the pictures as they are read.
const host = acquireVsCodeApi();
window.edgefxHost = host; // for the colour wheel (media/colour.js)

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  // Every click shows at once, a hand's or a script's (media/buttons.css).
  button.classList.add('hit');
  setTimeout(() => button.classList.remove('hit'), 100);
  if (!button.dataset.do) return;
  if (button.dataset.do === 'colour') { window.edgefxColour?.(); return; }
  host.postMessage({
    do: button.dataset.do,
    ahead: Number(document.querySelector('[data-ahead]')?.value) || undefined,
    where: document.querySelector('[data-where]')?.value,
    ...(button.dataset.emitter !== undefined ? { system: Number(button.dataset.system), emitter: Number(button.dataset.emitter) } : {}),
  });
});

window.addEventListener('message', ({ data }) => {
  if (data.said !== undefined) document.querySelector('.said').textContent = data.said;
  if (data.playing !== undefined) {
    // The button of what plays stays lit, until it is stopped or another plays.
    const at = data.playing;
    for (const b of document.querySelectorAll('[data-do="play"], [data-do="solo"]')) b.classList.toggle('on', !!at && (at.keep ? b.dataset.do === 'solo' && Number(b.dataset.system) === at.keep.system && Number(b.dataset.emitter) === at.keep.emitter : b.dataset.do === 'play'));
  }
  if (data.colour) { if (window.edgefxColour) window.edgefxColour(); else document.querySelector('.said').textContent = 'Nothing in this effect has a colour EDGEfx can change.'; }
  if (data.picture) {
    for (const img of document.querySelectorAll('img[data-picture]')) if (img.dataset.picture === data.picture) { if (data.src) img.src = data.src; else img.alt = 'This picture could not be read'; }
  }
});
addEventListener('load', () => host.postMessage({ do: 'ready' }));
