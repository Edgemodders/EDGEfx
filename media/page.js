// The effect page's script: its buttons, what the game said, and the pictures as they are read.
const host = acquireVsCodeApi();
window.edgefxHost = host; // for the colour wheel (media/colour.js)
// What VS Code keeps for this page over a window reload, so the tab comes back (src/webview.ts).
if (document.body.dataset.state) host.setState(JSON.parse(document.body.dataset.state));

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  // Every click shows at once, a hand's or a script's (media/buttons.css).
  button.classList.add('hit');
  setTimeout(() => button.classList.remove('hit'), 100);
  if (button.dataset.group) { for (const b of document.querySelectorAll('.group input[type="checkbox"]')) b.checked = button.dataset.group === 'all'; ticked(); return; }
  if (!button.dataset.do) return;
  if (button.dataset.do === 'colour') { window.edgefxColour?.(); return; }
  // Once asked, it is not asked again: the page is drawn anew after it, with every part in its new place.
  if (button.dataset.do === 'removePart' || button.dataset.do === 'removeItem') button.disabled = true;
  host.postMessage({
    do: button.dataset.do,
    ahead: Number(document.querySelector('[data-ahead]')?.value) || undefined,
    where: document.querySelector('[data-where]')?.value,
    ...(button.dataset.emitter !== undefined ? { system: Number(button.dataset.system), emitter: Number(button.dataset.emitter) } : {}),
    ...(button.dataset.at !== undefined ? { at: Number(button.dataset.at) } : {}),
    ...(button.dataset.item !== undefined ? { item: Number(button.dataset.item) } : {}),
    ...(button.dataset.name !== undefined ? { name: button.dataset.name } : {}),
  });
});

/** In a group: how many are ticked, and which are not. */
function ticked() {
  const rows = [...document.querySelectorAll('.group tr[data-key]')].map((r) => ({ key: r.dataset.key, on: r.querySelector('input').checked }));
  const keys = rows.filter((r) => !r.on).map((r) => r.key);
  document.querySelector('.count').textContent = rows.length - keys.length;
  host.setState({ ...host.getState(), off: keys });
  host.postMessage({ do: 'groupOff', keys });
}
document.addEventListener('change', (event) => {
  if (event.target.matches('.group tr input')) ticked();
  if (event.target.matches('[data-begins]') && event.target.value !== '') moved(event.target);
});

// A start is sent once the modder stops for a moment, the newest only, so clicks on the arrows make one move.
const waiting = new Map();
function moved(input) {
  const item = Number(input.dataset.begins);
  clearTimeout(waiting.get(item));
  waiting.set(item, setTimeout(() => { waiting.delete(item); host.postMessage({ do: 'start', item, start: Number(input.value) }); }, 400));
}

// A change draws the page again: it stays where the modder was on it.
const where = `edgefx:${document.querySelector('.path')?.innerText ?? ''}`;
try { const y = Number(sessionStorage.getItem(where)); if (y) scrollTo(0, y); addEventListener('scroll', () => sessionStorage.setItem(where, String(Math.round(scrollY))), { passive: true }); } catch { /* it starts at the top */ }

window.addEventListener('message', ({ data }) => {
  if (data.gameTab) document.querySelector('[data-do="gameTab"]')?.removeAttribute('hidden'); // REDcode was still starting when the page was drawn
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
