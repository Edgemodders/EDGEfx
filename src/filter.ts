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

  /** For a view the filter emptied. */
  emptied(what: string): string { return `No ${what} has "${this.typed}" in its name or path. Clear the Filter to see them all.`; }
}

/**
 * Where a view says what is on (the owner's word for every EDGE tool, 2026-12-26): the full state, both at once, on a
 * line above the rows, which wraps in a narrow side bar, and a short word in the header. EDGEhack's viewState, the same
 * words. Neither when nothing is on.
 */
export function viewState(o: { search?: string; hits?: number; filter?: string; shown: number; of: number }): { short?: string; message?: string } {
  const short = [o.search ? 'search' : '', o.filter ? 'filter' : ''].filter(Boolean).join(' · ');
  const parts = [
    o.search ? `Search "${o.search}": ${o.hits ?? 0} found` : '',
    o.filter ? `Filter "${o.filter}": ${o.shown} of ${o.of}` : '',
  ].filter(Boolean);
  return { ...(short ? { short } : {}), ...(parts.length ? { message: parts.join(' · ') } : {}) };
}
