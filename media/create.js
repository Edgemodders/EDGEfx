// The Create view's form. What is typed is kept, so hiding the view loses nothing. Start from and Colour follow the
// words (src/work/words.ts reads them) until the modder picks one by hand.
(() => {
  const host = acquireVsCodeApi();
  const page = document.getElementById('create');
  const get = (s) => page.querySelector(s);
  const FIELDS = ['words', 'start', 'colour', 'metres', 'seconds', 'name', 'motion', 'strength', 'across', 'life'];
  const at = Object.fromEntries(FIELDS.map((n) => [n, get(`[name="${n}"]`)]));
  const kept = { picked: {}, ...(host.getState() ?? {}) };
  for (const n of FIELDS) if (kept[n] !== undefined) at[n].value = kept[n];
  let key = 'unknown';

  const notes = {
    none: ['Pictures from words are drawn by OpenAI, a paid service. You need a key of your own, from platform.openai.com.', 'Add Key...'],
    denied: ['You told REDcode that EDGEfx may not use your OpenAI key. Its Keys view can change that.', 'Show Keys'],
    old: ['Pictures from words need a newer REDcode.', 'Show REDcode'],
  };

  function show() {
    const game = at.start.selectedOptions[0]?.hasAttribute('data-game') ?? false;
    const shatter = at.start.selectedOptions[0]?.hasAttribute('data-shatter') ?? false;
    get('.plain').hidden = game || shatter;
    get('.shatter').hidden = !shatter;
    get('[data-note="game"]').hidden = !game;
    const note = game ? undefined : notes[key];
    get('.notice').hidden = !note;
    if (note) [get('.notice p').textContent, get('.notice button').textContent] = note;
    get('[data-create="words"]').hidden = game || !!note;
    get('[data-create="words"]').disabled = !at.words.value.trim();
  }
  function keep() { host.setState({ picked: kept.picked, ...Object.fromEntries(FIELDS.map((n) => [n, at[n].value])) }); show(); }

  page.addEventListener('input', (e) => {
    if (e.target === at.start || e.target === at.colour) kept.picked[e.target.name] = true;
    if (e.target === at.words) { if (!at.words.value.trim()) kept.picked = {}; host.postMessage({ do: 'read', words: at.words.value }); }
    keep();
  });
  page.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    button.classList.add('hit');
    setTimeout(() => button.classList.remove('hit'), 100);
    if (button.dataset.create === 'key') { host.postMessage({ do: 'key', state: key }); return; }
    host.postMessage({ do: button.dataset.create, ...Object.fromEntries(FIELDS.map((n) => [n, at[n].value])) });
  });
  window.addEventListener('message', ({ data }) => {
    if (data.key) { key = data.key; show(); }
    if (data.read) { for (const n of ['start', 'colour']) if (!kept.picked[n] && (data.read[n] !== undefined || n === 'colour')) at[n].value = data.read[n] ?? ''; keep(); }
    if (data.focus) at.words.focus();
    if (data.made) { at.name.value = ''; keep(); } // a name is for one effect; the words stay, to try again
  });
  show();
  host.postMessage({ do: 'ready' });
})();
