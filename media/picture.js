// The picture page: the gallery loads its sheets as they come into view, the one picked is played as the game would
// play it (docs/testing.md, "Picture sheets in the game"), and Save hands over the sheet, its grid and how it plays.
(() => {
  const page = document.querySelector('main.picture');
  if (!page) return;
  const host = window.edgefxHost;
  const get = (s) => page.querySelector(s);
  const picked = get('.picked');
  const canvas = get('.picked canvas');
  const ctx = canvas.getContext('2d');
  const [columns, rows, how, number] = ['columns', 'rows', 'how', 'number'].map((n) => get(`[name="${n}"]`));
  const images = new Map(); // a sheet's picture, by its path
  const asked = new Set();
  let now = { path: picked.dataset.path, own: undefined };
  const LIFE = 2; // seconds a particle lives in the preview

  const ask = (path) => { if (asked.has(path)) return; asked.add(path); host.postMessage({ do: 'sheet', path }); };
  const grid = () => [columns, rows].map((x) => Math.min(64, Math.max(1, Math.round(Number(x.value)) || 1)));
  const cardOf = (p) => [...page.querySelectorAll('.card')].find((b) => b.dataset.sheet === p);
  const name = (p) => cardOf(p)?.dataset.name ?? p.split(/[\\/]/).pop().replace(/\.xbm$/i, '');

  function tell() {
    const [c, r] = grid();
    get('.which').textContent = `${name(now.own ?? now.path)}, ${c * r === 1 ? 'one picture' : `${c * r} pictures`}`;
    const label = get('.number span');
    if (!label) return;
    get('.number').hidden = how.value === 'one';
    label.textContent = how.value === 'life' ? `Pictures, of its ${c * r}` : 'Pictures a second';
  }

  let start = performance.now();
  function draw(t) {
    requestAnimationFrame(draw);
    const image = images.get(now.own ?? now.path);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!image?.naturalWidth) return;
    const [c, r] = grid();
    const all = c * r;
    const age = (t - start) / 1000;
    const n = Number(number?.value) || 0;
    const at = !how ? 0 : how.value === 'life' ? ((age % LIFE) / LIFE) * n : how.value === 'speed' ? age * n : Math.floor(age) * 7;
    const tile = Math.floor(at) % all;
    const [w, h] = [image.naturalWidth / c, image.naturalHeight / r];
    const scale = Math.min(canvas.width / w, canvas.height / h);
    ctx.drawImage(image, (tile % c) * w, Math.floor(tile / c) * h, w, h, (canvas.width - w * scale) / 2, (canvas.height - h * scale) / 2, w * scale, h * scale);
  }

  /** Takes a sheet: its grid, and as many pictures over the life as it has. */
  function take(what, c, r) {
    const [was, wasRows] = grid();
    const whole = how?.value === 'life' && Number(number.value) >= was * wasRows - 1;
    now = what;
    columns.value = c;
    rows.value = r;
    if (how?.value === 'life' && (whole || Number(number.value) > c * r)) number.value = c * r;
    for (const b of page.querySelectorAll('.card')) b.classList.toggle('on', b.dataset.sheet === (now.own ?? now.path));
    start = performance.now();
    tell();
  }

  const words = get('.words');
  const price = () => { get('[data-picture="make"]').textContent = get('[name="kind"]').selectedOptions[0].dataset.price; };
  const notes = {
    none: ['Pictures from words are drawn by OpenAI, a paid service. You need a key of your own, from platform.openai.com.', 'Add Key...'],
    denied: ['You told REDcode that EDGEfx may not use your OpenAI key. Its Keys view can change that.', 'Show Keys'],
    old: ['Pictures from words need a newer REDcode.', 'Show REDcode'],
  };
  let key = 'unknown';
  function showWords() {
    const note = notes[key];
    words.querySelector('.notice').hidden = !note;
    if (note) [words.querySelector('.notice p').textContent, words.querySelector('.notice button').textContent] = note;
    get('[data-picture="make"]').hidden = !!note;
    get('[data-picture="make"]').disabled = !get('[name="words"]').value.trim();
  }
  for (const n of ['words', 'kind']) get(`[name="${n}"]`).addEventListener('input', () => { price(); showWords(); });
  /** A card taken: one made from words is an image of the modder's own, the game's are named by their path. */
  const pickCard = (card) => take(card.dataset.name ? { path: now.path, own: card.dataset.sheet } : { path: card.dataset.sheet }, card.dataset.columns, card.dataset.rows);

  page.addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (card) { ask(card.dataset.sheet); pickCard(card); return; }
    const button = event.target.closest('[data-picture]');
    if (!button || button.tagName !== 'BUTTON') return;
    if (button.dataset.picture === 'own') { host.postMessage({ do: 'ownPicture' }); return; }
    if (button.dataset.picture === 'words') { words.hidden = !words.hidden; showWords(); if (!words.hidden) { host.postMessage({ do: 'wordsKey' }); get('[name="words"]').focus(); } return; }
    if (button.dataset.picture === 'key') { host.postMessage({ do: 'fixKey', state: key }); return; }
    if (button.dataset.picture === 'make') { host.postMessage({ do: 'makePicture', words: get('[name="words"]').value, kind: get('[name="kind"]').value }); return; }
    const [c, r] = grid();
    host.postMessage({ do: 'setPicture', path: now.path, own: now.own, columns: c, rows: r, how: how?.value, number: Number(number?.value), play: button.dataset.picture === 'play' });
  });
  for (const x of [columns, rows, how, number]) x?.addEventListener('input', () => { start = performance.now(); tell(); });
  how?.addEventListener('change', () => { const [c, r] = grid(); number.value = how.value === 'life' ? c * r : 12; tell(); });
  get('[name="find"]').addEventListener('input', (event) => {
    const words = event.target.value.toLowerCase().split(/[\s,]+/).filter(Boolean);
    for (const b of page.querySelectorAll('.card')) b.hidden = !words.every((w) => b.dataset.words.includes(w));
  });

  const seen = new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting) { ask(x.target.dataset.sheet); seen.unobserve(x.target); } }, { rootMargin: '300px' });
  for (const b of page.querySelectorAll('.card')) seen.observe(b);

  window.addEventListener('message', ({ data }) => {
    if (data.key) { key = data.key; showWords(); return; }
    if (data.made) {
      get('.made').hidden = false;
      get('.made .gallery').insertAdjacentHTML('afterbegin', data.card);
      asked.add(data.made);
    }
    const got = data.sheet ?? data.own ?? data.made;
    if (!got) return;
    if (!data.src) { for (const b of page.querySelectorAll('.card')) if (b.dataset.sheet === got) b.querySelector('img').alt = 'This sheet could not be read'; return; }
    const image = new Image();
    image.src = data.src;
    images.set(got, image);
    for (const b of page.querySelectorAll('.card')) if (b.dataset.sheet === got) b.querySelector('img').src = data.src;
    if (data.made) pickCard(cardOf(got));
    if (data.own) take({ own: got }, data.columns ?? 1, data.rows ?? 1);
  });
  ask(now.path);
  take(now, picked.dataset.columns, picked.dataset.rows);
  requestAnimationFrame(draw);
})();
