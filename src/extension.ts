// EDGEfx's extension, at X0: the side bar's Effects view (empty, with a link to the plan) and one
// command. Finding and reading the game's effects is X1 (docs/design.md).
import * as vscode from 'vscode';
import { DOCS_URL } from './links.ts';

/** The Effects view has no rows yet; its welcome text (package.json) says so. */
class EffectsView implements vscode.TreeDataProvider<never> {
  getTreeItem(): vscode.TreeItem {
    throw new Error('The Effects view has no rows yet');
  }
  getChildren(): never[] {
    return [];
  }
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('edgefx.effects', new EffectsView()),
    vscode.commands.registerCommand('edgefx.openDocs', () => vscode.env.openExternal(vscode.Uri.parse(DOCS_URL))),
  );
}

export function deactivate(): void {}
