// The colour wheel of an effect's page: hue round the wheel, strength from its middle out, brightness below it. It
// opens from Colour... on the page or Change..., and answers with a colour as #rrggbb and the emitters it is for.
// On the page of a group it is always there, and answers with the colour for all of them.
(() => {
  const box = document.querySelector('.colour');
  if (!box) return;
  const get = (s) => box.querySelector(s);
  const wheel = get('canvas');
  const ctx = wheel.getContext('2d');
  const size = wheel.width;
  const mid = size / 2;
  const rim = mid - 6;
  let [hue, strength, bright] = [0, 1, 1];

  const rgb = (h, s, v) => [5, 3, 1].map((n) => { const k = (n + h * 6) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); });
  const hex = () => `#${rgb(hue, strength, bright).map((x) => x.toString(16).padStart(2, '0')).join('')}`;
  function take(text) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text.trim());
    if (!m) return false;
    const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16) / 255);
    const high = Math.max(r, g, b), d = high - Math.min(r, g, b);
    if (d) hue = (((high === r ? (g - b) / d : high === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6) % 1 + 1) % 1;
    strength = high ? d / high : 0;
    bright = high;
    return true;
  }

  function draw() {
    const image = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [dx, dy] = [x - mid + 0.5, mid - y - 0.5];
      const far = Math.hypot(dx, dy);
      if (far > rim + 1) continue;
      const [r, g, b] = rgb((Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1, Math.min(1, far / rim), bright);
      image.data.set([r, g, b, 255 * Math.min(1, rim + 1 - far)], (y * size + x) * 4);
    }
    ctx.putImageData(image, 0, 0);
    const a = hue * 2 * Math.PI;
    for (const [w, c] of [[4, '#000'], [2, '#fff']]) { ctx.beginPath(); ctx.arc(mid + Math.cos(a) * strength * rim, mid - Math.sin(a) * strength * rim, 7, 0, 2 * Math.PI); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }
    get('.now').style.backgroundColor = hex();
    if (document.activeElement !== get('[name="hex"]')) get('[name="hex"]').value = hex();
    get('[name="bright"]').value = Math.round(bright * 100);
  }

  const point = (event) => {
    const r = wheel.getBoundingClientRect();
    const [dx, dy] = [((event.clientX - r.left) / r.width) * size - mid, mid - ((event.clientY - r.top) / r.height) * size];
    hue = (Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1;
    strength = Math.min(1, Math.hypot(dx, dy) / rim);
    if (!bright) bright = 1;
    draw();
  };
  wheel.addEventListener('pointerdown', (event) => { wheel.setPointerCapture(event.pointerId); point(event); });
  wheel.addEventListener('pointermove', (event) => { if (event.buttons) point(event); });
  // The wheel by keys: round with left and right, in and out with up and down.
  wheel.addEventListener('keydown', (event) => {
    const turn = { ArrowLeft: 1 / 72, ArrowRight: -1 / 72 }[event.key], out = { ArrowUp: 0.05, ArrowDown: -0.05 }[event.key];
    if (turn === undefined && out === undefined) return;
    event.preventDefault();
    hue = (hue + (turn ?? 0) + 1) % 1;
    strength = Math.min(1, Math.max(0, strength + (out ?? 0)));
    draw();
  });
  get('[name="bright"]').addEventListener('input', (event) => { bright = Number(event.target.value) / 100; draw(); });
  get('[name="hex"]').addEventListener('input', (event) => { const ok = take(event.target.value); event.target.setAttribute('aria-invalid', String(!ok)); if (ok) draw(); });
  box.addEventListener('click', (event) => {
    const named = event.target.closest('[data-hex]');
    if (named) { take(named.dataset.hex); draw(); return; }
    const answer = event.target.closest('[data-pick]')?.dataset.pick;
    if (!answer) return;
    if (answer === 'group') { window.edgefxHost.postMessage({ do: 'recolour', hex: hex(), where: get('[name="where"]')?.value }); return; }
    box.close();
    if (answer === 'cancel') return;
    const only = get('[name="only"]')?.value ?? 'all';
    window.edgefxHost.postMessage({ do: 'setColour', hex: hex(), only: only === 'all' ? undefined : only === 'light' ? only : Number(only), play: answer === 'play' });
  });
  for (const b of box.querySelectorAll('[data-hex]')) b.style.backgroundColor = b.dataset.hex;
  if (box.tagName !== 'DIALOG') { take(box.dataset.start); draw(); return; }
  window.edgefxColour = () => { take(box.dataset.start); get('.was').style.backgroundColor = box.dataset.start; get('[name="hex"]').removeAttribute('aria-invalid'); box.showModal(); draw(); wheel.focus(); };
})();
