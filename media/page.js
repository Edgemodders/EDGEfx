// The effect page's script: its buttons, what the game said, and the pictures as they are read.
const host = acquireVsCodeApi();
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-do]');
  if (!button) return;
  host.postMessage({
    do: button.dataset.do,
    ahead: Number(document.querySelector('[data-ahead]')?.value) || undefined,
    where: document.querySelector('[data-where]')?.value,
    ...(button.dataset.emitter !== undefined ? { system: Number(button.dataset.system), emitter: Number(button.dataset.emitter) } : {}),
  });
});
window.addEventListener('message', ({ data }) => {
  if (data.said !== undefined) document.querySelector('.said').textContent = data.said;
  if (data.picture) {
    for (const img of document.querySelectorAll('img[data-picture]')) if (img.dataset.picture === data.picture) { if (data.src) img.src = data.src; else img.alt = 'This picture could not be read'; }
  }
});
host.postMessage({ do: 'ready' });
