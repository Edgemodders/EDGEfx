// Shows the report of Check the Packed Copy beside the effect's page, in one panel that the next check takes over.
import * as vscode from 'vscode';
import { checkPage } from './effects/checkHtml.ts';
import { type FileCheck, report } from './particles/check.ts';
import { frameOf } from './webview.ts';

let panel: vscode.WebviewPanel | undefined;
let text = '';
let now: { path: string; file?: string } | undefined;

/** `again`: what to check again after a window reload. `into`: the panel VS Code brought back. */
export function showReport(extensionUri: vscode.Uri, path: string, check: FileCheck, made: string, again: { path: string; file?: string }, into?: vscode.WebviewPanel): void {
  now = again;
  text = report(path, check, made, !!again.file);
  if (into || !panel) {
    const mine = into ?? vscode.window.createWebviewPanel('edgefx.check', 'Check', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true });
    panel = mine;
    mine.onDidDispose(() => { if (panel === mine) panel = undefined; });
    mine.webview.onDidReceiveMessage(async (m: { do?: string }) => {
      if (m.do === 'fix' && now?.file) { await vscode.commands.executeCommand('edgefx.fix', now); return; }
      if (m.do !== 'copyReport') return;
      await vscode.env.clipboard.writeText(text);
      void mine.webview.postMessage({ said: 'The report is on the clipboard, as Markdown.' });
    });
  }
  panel.title = `Check: ${path.split(/[\\/]/).pop()}`;
  panel.webview.html = frameOf(panel, extensionUri)(checkPage(path, check, made, !!again.file), again);
  if (!into) panel.reveal(undefined, true);
}
