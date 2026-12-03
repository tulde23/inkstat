import { resultsFor, type DocumentTemplate, type ExtractionRun } from '@inkstat/ocr-engine';

import { documentFor, passesOf, passRegion } from './read';
import { isGrid } from './ticks';
import type { FormTemplate, RowTable } from './types';
import { parseValue } from './values';

/**
 * A row table is read two columns at a time beside its key. Where most of a row is
 * blank, a small model can put the one value written in the wrong column of the
 * pass (the logger's initials under "Cl2 / non-Cl2"), or in the key's place (a
 * fuel stop given as the trip line). Both show in the first read:
 * - a value that isn't what its column holds (a choice that isn't one of its
 *   options, a number that isn't a number);
 * - keys that match none of the rows the table's other passes found.
 * Such passes are read again a column at a time: with only the key beside it, a
 * value has no neighbour to slip into.
 */

export interface SplitPlan {
  /** The template with the suspect columns marked to be read on their own. */
  template: FormTemplate;
  /** Just the new single-column passes. */
  doc: DocumentTemplate;
  /** Results of the first read to drop (the suspect passes). */
  drop: string[];
}

const keyOf = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

type Rows = Record<string, unknown>[];
const rowsOf = (run: ExtractionRun, region: string): Rows =>
  resultsFor(run, region).flatMap((r) => (r.data as { rows?: Rows } | null)?.rows ?? []);

export function splitPlan(t: FormTemplate, run: ExtractionRun, { ink = false }: { ink?: boolean } = {}): SplitPlan | null {
  const single = new Map<string, string[]>();
  const drop: string[] = [];
  for (const table of t.tables) {
    if (table.orientation !== 'rows' || !table.rect || (ink && isGrid(table))) continue;
    const all = passesOf(table).filter((p) => p.key && !p.byPosition);
    const passes = all.filter((p) => p.cols.length > 1);
    if (!passes.length) continue;
    const rows = new Map(all.map((p) => [p, rowsOf(run, passRegion(table.id, p.cols[0].id))]));
    // A printed heading read as a row ("DATE") says nothing about slipping.
    const printed = new Set([table.label, ...table.columns.map((c) => c.label)].map(keyOf));
    const keyIn = (r: Record<string, unknown>) => {
      const k = keyOf(r._key);
      return printed.has(k) ? '' : k;
    };
    for (const p of passes) {
      const mine = rows.get(p)!;
      // Rows with a value that isn't what its column holds. One is a misread; a slip
      // repeats down the page.
      const misfits = mine.filter((r) => p.cols.some((c) => r[c.id] != null && !parseValue(c, r[c.id]).ok)).length;
      // Keys that no other pass found.
      const known = new Set(all.filter((q) => q !== p).flatMap((q) => rows.get(q)!.map(keyIn).filter(Boolean)));
      const keys = mine.map(keyIn).filter(Boolean);
      const strays = keys.filter((k) => !known.has(k)).length;
      const stray = known.size > 0 && strays >= 2 && strays > keys.length / 2;
      if (misfits < 2 && !stray) continue;
      single.set(table.id, [...(single.get(table.id) ?? []), ...p.cols.map((c) => c.id)]);
      drop.push(passRegion(table.id, p.cols[0].id));
    }
  }
  if (!single.size) return null;
  const template: FormTemplate = {
    ...t,
    tables: t.tables.map((x) => (x.orientation === 'rows' && single.has(x.id) ? ({ ...x, single: [...(x.single ?? []), ...single.get(x.id)!] } as RowTable) : x)),
  };
  // Only the passes that are new: one per suspect column.
  const ids = new Set([...single].flatMap(([table, cols]) => cols.map((c) => passRegion(table, c))));
  const full = documentFor(template, { ink });
  return { template, doc: { ...full, id: `split.${t.id}`, regions: full.regions.filter((r) => ids.has(r.id)) }, drop };
}

/** The first read without the suspect passes, plus the second. */
export function mergeRuns(first: ExtractionRun, second: ExtractionRun, drop: string[]): ExtractionRun {
  return {
    ...first,
    results: [...first.results.filter((r) => !drop.includes(r.regionId)), ...second.results],
    finishedAt: first.finishedAt + (second.finishedAt - second.startedAt),
  };
}
