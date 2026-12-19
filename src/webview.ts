// What EDGEfx's pages share: their icon, the folders they may load from, and the HTML around them. `state` is what
// VS Code keeps for a page over a window reload (media/page.js hands it in), for the page to be opened with again.
import * as vscode from 'vscode';
import { esc } from './effects/html.ts';

export function frameOf(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, folders: vscode.Uri[] = []): (body: string, state?: unknown) => string {
  const at = (...p: string[]) => vscode.Uri.joinPath(extensionUri, ...p);
  const w = panel.webview;
  w.options = { enableScripts: true, localResourceRoots: [...folders, at('media')] };
  panel.iconPath = { light: at('images', 'page-light.svg'), dark: at('images', 'page-dark.svg') };
  const media = (f: string) => w.asWebviewUri(at('media', f));
  return (body, state) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${w.cspSource}; style-src ${w.cspSource}; script-src ${w.cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${media('page.css')}"><link rel="stylesheet" href="${media('buttons.css')}"></head>
<body${state === undefined ? '' : ` data-state="${esc(JSON.stringify(state))}"`}>${body}<script src="${media('page.js')}"></script><script src="${media('colour.js')}"></script><script src="${media('picture.js')}"></script></body></html>`;
}
