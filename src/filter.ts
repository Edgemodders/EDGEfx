// A view's Filter, as every EDGE tool's side bar views have it (EDGEweb's conventions, "Search and Filter"): it narrows
// what the view shows, the whole list or a search's hits, in place, keeping the tree. It matches what was typed: every
// word of it, in any order, somewhere in a row's name or path, case aside. It never adds a row, and stays on until it is
// cleared. Search, where a view has it, decides what is in the view; Filter only narrows that. No VS Code imports.

export class Filter {
  private typed = '';
  private words: string[] = [];

  /** What was typed, as it was typed. */
  get text(): string { return this.typed; }

  get on(): boolean { return this.words.length > 0; }

  /** Sets what to keep; an empty text keeps everything. */
  set(text: string): void {
    this.typed = text.trim();
    this.words = this.typed.toLowerCase().split(/\s+/).filter(Boolean);
  }

  /** Whether a row stays: every word in one of its fields, or anywhere across them. */
  keeps(...fields: (string | undefined)[]): boolean {
    if (!this.on) return true;
    const text = fields.filter(Boolean).join('\n').toLowerCase();
    return this.words.every((w) => text.includes(w));
  }

  /** For the view's header. */
  label(): string { return this.on ? `filter "${this.typed}"` : ''; }

  /** For a view the filter emptied. */
  emptied(what: string): string { return `No ${what} has "${this.typed}" in its name or path. Clear the Filter to see them all.`; }
}
