// Copies an effect to a file with a game path of its own, through REDbridge. No VS Code imports.
import * as fs from 'node:fs';
import { cloneEffect, print } from '../particles/effect.ts';

export interface Writer {
  toJson(path: string): Promise<{ json: string | null }>;
  fileToJson(file: string): Promise<{ json: string | null }>;
  fromJson(outFile: string, source: { json: string }): Promise<unknown>;
}

/** Where an effect is: in the game's files, or on disk. */
export interface Source {
  path: string;
  file?: string;
}

/** Writes a copy of an effect to `file`, to be at `path` in the game's files. A file that keeps its path is copied as it is. */
export async function copyEffect(bridge: Writer, from: Source, path: string, file: string): Promise<void> {
  if (from.file && from.path === path) { fs.copyFileSync(from.file, file); return; }
  const { json } = await (from.file ? bridge.fileToJson(from.file) : bridge.toJson(from.path));
  const effect = JSON.parse(json ?? 'null');
  if (effect?.Data?.RootChunk?.$type !== 'worldEffect') throw new Error(`${from.file ?? from.path} could not be read as an effect.`);
  await bridge.fromJson(file, { json: print(cloneEffect(effect, path)) });
}
