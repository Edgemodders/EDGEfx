// Which rows of a side bar view are open: the owner's rule for every EDGE tool (2026-12-25) for a view whose rows a
// filter or a search opens by themselves, so their matches show. After REDcode's openRows.ts, with the filter's own
// part of the rule (EDGEweb's reruns of 2026-12-28 found both missing in EDGEfx's Effects view):
// - A row the modder folds while a filter is on stays folded as its words change and after its Clear, until a new
//   filter finds something in it; after that filter's Clear it is folded again.
// - A row nobody touched under a filter goes back to how it was before it.
// - A new search opens what it finds, as a new filter does.
// VS Code sends expand and collapse events only for what the modder does, never for a row drawn open, so what a
// filter opened by itself is never mistaken for the modder's. VS Code also forgets a row's state once a filter or a
// search takes it out of the view, and keeps its own for a row it knows; so the view gives each row its state from
// here, and an id with `context` in it, which changes whenever the rule may give other states. No VS Code imports.

export class FoldRule {
  /** The rows whose state is not the view's default, from everything the modder did. */
  private readonly differ = new Set<string>();
  /** What the modder opened and folded since this search or filter came on; undefined with neither on. */
  private byHand: Map<string, boolean> | undefined;
  /** What it was when the filter came on, with a search on: what its Clear goes back to. */
  private beforeFilter: Map<string, boolean> | undefined;
  private filtering = false;
  private searching = false;
  /** Changes whenever the rows may take other states: part of each row's id. */
  context = 0;

  /** Whether the view's rows start open. */
  readonly openAtFirst: boolean;

  constructor(openAtFirst = false) {
    this.openAtFirst = openAtFirst;
  }

  /** The filter is on or off (its words changing keeps it on). */
  filter(on: boolean): void {
    if (on && !this.filtering) {
      this.beforeFilter = this.byHand && new Map(this.byHand);
      this.byHand = new Map(); // a new filter opens what it finds
      this.context++;
    } else if (!on && this.filtering) {
      // Back to how it was, with what was done by hand under the filter kept.
      this.byHand = this.searching ? new Map([...(this.beforeFilter ?? []), ...(this.byHand ?? [])]) : undefined;
      this.beforeFilter = undefined;
      this.context++;
    }
    this.filtering = on;
  }

  /** A search is set, with words or none. Under a filter its folds hold whatever the search. */
  search(on: boolean): void {
    this.searching = on;
    if (this.filtering) {
      this.beforeFilter = on ? new Map() : undefined; // the filter's Clear then shows this search's hits, opened by itself
      return;
    }
    this.byHand = on ? new Map() : undefined; // a new search opens what it finds
    this.context++;
  }

  /** The modder opened or folded a row. */
  note(key: string, open: boolean): void {
    this.byHand?.set(key, open);
    if (open === this.openAtFirst) this.differ.delete(key);
    else this.differ.add(key);
  }

  /** Whether a row is open: with a search or a filter on, as the modder left it since, else as it opens by itself. */
  isOpen(key: string, byItself: boolean): boolean {
    if (this.byHand) return this.byHand.get(key) ?? byItself;
    return this.differ.has(key) !== this.openAtFirst;
  }
}
