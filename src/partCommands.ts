// Parts, from the effect's page: Add Part..., Add Light, Remove, and where each starts. The questions are VS Code's own.
import * as vscode from 'vscode';
import { COLOURS } from './effects/colours.ts';
import { fromWords, keyState } from './fromWords.ts';
import type { Hub, Shown } from './hub.ts';
import { EffectPage } from './page.ts';
import { game } from './redcode.ts';
import { STARTS } from './work/create.ts';
import { addFromGame, addFromStart, addOneLight, moveOne, removeOne } from './work/partIt.ts';
import { SIDE, nameFrom, price, readWords } from './work/words.ts';

type Command = (id: string, run: (...args: any[]) => unknown) => vscode.Disposable;

const own = (e: Shown) => { if (!e?.file) throw new Error("This is the game's own effect. Clone it to the Desk, and change the copy."); return { file: e.file, gamePath: e.path }; };

/** A colour by name, or nothing when the question was closed. */
async function pickColour(title: string, first?: string): Promise<[number, number, number] | undefined> {
  const names = Object.keys(COLOURS);
  const order = first ? [first, ...names.filter((n) => n !== first)] : names;
  const pick = await vscode.window.showQuickPick(order.map((n) => ({ label: n[0].toUpperCase() + n.slice(1), n })), { title, placeHolder: 'Its colour. Any other is on the wheel, once it is there' });
  return pick && COLOURS[pick.n];
}

/** When it starts, or nothing when the question was closed. */
async function pickStart(title: string): Promise<number | undefined> {
  const typed = await vscode.window.showInputBox({ title, prompt: 'When does it start, in seconds from the beginning of the effect? You can change it later, on the page', value: '0', validateInput: (v) => (v.trim() !== '' && Number(v) >= 0 && Number(v) <= 120 ? undefined : 'Type a number from 0 to 120.') });
  return typed === undefined ? undefined : Number(typed);
}

export function registerParts(hub: Hub, command: Command): vscode.Disposable[] {
  const plain = STARTS.filter((s) => !s.path);
  const done = async (e: Shown, said: string) => { await EffectPage.show(hub, e); EffectPage.say(said); };

  return [
    command('edgefx.part.add', async (e: Shown) => {
      const to = own(e);
      const title = `Add a Part to ${e.name}`;
      const kinds = [
        { label: '$(sparkle) From Words...', description: `drawn from your description, ${price('sheet')}`, do: 'words', id: '' },
        { label: "$(search) From One of the Game's Effects...", description: 'just its sparks, its smoke, one flame', do: 'game', id: '' },
        { label: 'Plain, with a puff of smoke', kind: vscode.QuickPickItemKind.Separator, do: '', id: '' },
        ...plain.map((s) => ({ label: s.label, description: '', do: 'start', id: s.id })),
        { label: "All of one of the game's", kind: vscode.QuickPickItemKind.Separator, do: '', id: '' },
        ...STARTS.filter((s) => s.path).map((s) => ({ label: s.label, description: '', do: 'start', id: s.id })),
      ];
      const kind = await vscode.window.showQuickPick(kinds, { title, placeHolder: 'What should the new part be?' });
      if (!kind?.do) return;
      const { bridge, dir } = await game();

      if (kind.do === 'game') {
        const { entries } = await hub.catalog();
        const from = await vscode.window.showQuickPick(entries.map((x) => ({ label: x.name, description: `${x.kind} · ${x.place}`, x })), { title, placeHolder: "One of the game's effects", matchOnDescription: true });
        if (!from) return;
        const { info } = await hub.effect(from.x);
        const parts = info.systems.filter((s) => s.inside).flatMap((s) => s.emitters).map((x, at) => ({ label: `${at + 1}  ${x.name}`, detail: x.sentences.join(' '), at, name: x.name }));
        if (!parts.length) throw new Error(`${from.x.name} carries no particles of its own.`);
        const part = parts.length === 1 ? parts[0] : await vscode.window.showQuickPick(parts, { title: `${title}, from ${from.x.name}`, placeHolder: 'Which of its parts?', matchOnDetail: true });
        if (!part) return;
        const at = await pickStart(title);
        if (at === undefined) return;
        await addFromGame(bridge, to, from.x.path, part.at, at, dir);
        await done(e, `${part.name} of ${from.x.name} is added. Press Play Live to see it.`);
        return;
      }

      let id = kind.id;
      let words: string | undefined;
      let colour: string | undefined;
      if (kind.do === 'words') {
        const key = await keyState();
        if (key !== 'ready' && key !== 'unknown') throw new Error("Pictures from words need an OpenAI key that EDGEfx may use. See REDcode's Keys view.");
        words = await vscode.window.showInputBox({ title, prompt: `What does this part look like? OpenAI draws it, for ${price('sheet')} on your own key, after the next questions`, placeHolder: 'curling wisps of smoke', validateInput: (v) => (v.trim() ? undefined : 'Describe it first.') });
        if (!words) return;
        const read = readWords(words);
        colour = read.colour;
        const first = plain.find((s) => s.id === read.start) ?? plain[0];
        const how = await vscode.window.showQuickPick([first, ...plain.filter((s) => s !== first)].map((s) => ({ label: s.label, id: s.id })), { title, placeHolder: 'How does it play?' });
        if (!how) return;
        id = how.id;
      }
      const isPlain = plain.some((s) => s.id === id);
      const rgb = isPlain ? await pickColour(title, colour ?? 'white') : undefined;
      if (isPlain && !rgb) return;
      const at = await pickStart(title);
      if (at === undefined) return;
      const { name } = await addFromStart(bridge, to, {
        start: id, rgb, ...(words ? { name: nameFrom(words).toLowerCase(), draw: async () => ({ file: (await fromWords('sheet', words)).file, columns: SIDE.sheet, rows: SIDE.sheet }) } : {}),
      }, at, hub.pictureStaging, dir);
      await done(e, `${name} is added. Press Play Live to see it.`);
    }),

    command('edgefx.part.light', async (e: Shown) => {
      const to = own(e);
      const title = `Add a Light to ${e.name}`;
      const rgb = await pickColour(title);
      if (!rgb) return;
      const at = await pickStart(title);
      if (at === undefined) return;
      const { bridge, dir } = await game();
      await addOneLight(bridge, to, rgb, at, dir);
      await done(e, 'A light is added. Press Play Live to see it.');
    }),

    command('edgefx.part.remove', async (e: Shown, which: { emitter: number } | { item: number }, name: string, layout?: string, ruid?: string) => {
      const to = own(e);
      if ((await vscode.window.showWarningMessage(`Remove ${name} from ${e.name}?`, { modal: true, detail: 'It is taken out of this copy. To get it back, add it again.' }, 'Remove')) !== 'Remove') { await EffectPage.show(hub, e); return; } // its button comes back
      try { const { bridge, dir } = await game(); await removeOne(bridge, to, which, dir, { name, layout, ruid }); } catch (err) { await EffectPage.show(hub, e); throw err; } // the page shows what is there now
      await done(e, `${name} is removed.`);
    }),

    command('edgefx.part.start', async (e: Shown, item: number, at: number, ruid?: string, system?: string) => {
      const to = own(e);
      try { const { bridge, dir } = await game(); await moveOne(bridge, to, item, at, dir, ruid, system); } finally { await EffectPage.show(hub, e); } // and the page shows what it is, when it could not be
      EffectPage.say(`It starts at ${at} s.`);
    }),
  ];
}
