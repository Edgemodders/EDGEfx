// A picture from words, asked for by a page: the modder's key from REDcode's shared keys, the progress in a notification,
// and one at a time, so a second press cannot spend twice. The price is on the button that calls this, and nothing else
// does. The key goes to the image service and nowhere else: never to a page, a log or a message.
import * as vscode from 'vscode';
import { redcode } from './redcode.ts';
import { type Kind, type Made, SERVICE, draw } from './work/words.ts';

const CALLER = 'EDGEfx';

/** Whether words can be used: `none` is set, the modder said no (`denied`), REDcode is too `old`, or it is not known yet. */
export type KeyState = 'ready' | 'none' | 'denied' | 'old' | 'unknown';

export async function keyState(): Promise<KeyState> {
  try {
    const { keys } = await redcode();
    if (!keys?.status) return 'old';
    const s = await keys.status(SERVICE, CALLER);
    return s.access === 'denied' ? 'denied' : s.set && !s.unreadable ? 'ready' : 'none';
  } catch { return 'unknown'; }
}

/** What a page does about the key: asks for one, or shows REDcode's Keys view. */
export async function fixKey(state: string | undefined): Promise<void> {
  if (state === 'denied') { await vscode.commands.executeCommand('redcode.keys.focus'); return; }
  if (state === 'old') { await vscode.commands.executeCommand('extension.open', 'edgemodders.redcode-cyberpunk'); return; }
  await (await redcode()).keys?.ask(SERVICE, CALLER);
}

/** When a key is set or removed, here or in another tool. */
export async function onKeys(then: () => void): Promise<vscode.Disposable | undefined> {
  return (await redcode()).keys?.onDidChange?.(then);
}

let drawing = false;

/** Draws it. Throws in words for the modder. */
export async function fromWords(kind: Kind, words: string): Promise<Made> {
  if (!words.trim()) throw new Error('Describe it first.');
  if (drawing) throw new Error('A picture is being made already. Wait for it to come back.');
  drawing = true;
  try {
    const { keys } = await redcode();
    if (!keys) throw new Error('Pictures from words need a newer REDcode. Update it in the Extensions view.');
    const key = await keys.get(SERVICE, CALLER);
    if (!key) throw new Error("There is no OpenAI key EDGEfx may use. See REDcode's Keys view.");
    return await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `EDGEfx: a picture from your words, ${kind === 'sheet' ? 'about a minute' : 'about 10 seconds'}` }, () => draw(kind, words, key));
  } finally { drawing = false; }
}
