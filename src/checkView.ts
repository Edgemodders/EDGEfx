// Shows the report of Check the Packed Copy beside the effect's page, in one panel that the next check takes over.
import * as vscode from 'vscode';
import { checkPage } from './effects/checkHtml.ts';
import { type FileCheck, report } from './particles/check.ts';

let panel: vscode.WebviewPanel | undefined;
let text = '';

export function showReport(extensionUri: vscode.Uri, path: string, check: FileCheck, made: string): void {
  text = report(path, check, made);
  if (!panel) {
    panel = vscode.window.createWebviewPanel('edgefx.check', 'Check', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(extensionUri, 'media')] });
    const icon = (theme: string) => vscode.Uri.joinPath(extensionUri, 'images', `page-${theme}.svg`);
    panel.iconPath = { light: icon('light'), dark: icon('dark') };
    panel.onDidDispose(() => { panel = undefined; });
    panel.webview.onDidReceiveMessage(async (m: { do?: string }) => {
      if (m.do !== 'copyReport') return;
      await vscode.env.clipboard.writeText(text);
      void panel?.webview.postMessage({ said: 'The report is on the clipboard, as Markdown.' });
    });
  }
  const w = panel.webview;
  const media = (f: string) => w.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', f));
  panel.title = `Check: ${path.split(/[\\/]/).pop()}`;
  w.html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${w.cspSource}; script-src ${w.cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${media('page.css')}"><link rel="stylesheet" href="${media('buttons.css')}"></head>
<body>${checkPage(path, check, made)}<script src="${media('page.js')}"></script></body></html>`;
  panel.reveal(undefined, true);
}
