import { resultsFor, type DocumentTemplate, type ExtractionRun, type NormRect, type PieceSpec, type RegionSpec } from '@inkstat/ocr-engine';

import { runChecks } from './checks';
import { namesIn, parseRule } from './formula';
import type { BoxField, CheckResult, ColumnTable, DataRow, FieldDef, FormData, FormTemplate, RowTable, Value } from './types';
import { describe, parseValue, schemaFor } from './values';

/**
 * A second look at what a failed check points to. The values a failed rule used are
 * read again, each on its own and enlarged (a misread in a pass of many values is
 * often read right alone). A second reading is kept only when it makes the check
 * pass: a real mistake on the paper reads the same again and stays flagged, and a
 * second reading that disagrees without fixing anything is no better than the first.
 */

/** Cells read again at most, per form (each is a model call of a few seconds). */
const MAX = 16;

const SYSTEM =
  'You transcribe paper forms exactly as written, printed or handwritten. ' +
  'Copy numbers digit for digit, every digit, and never calculate, correct or invent a value. ' +
  'If a box is blank or you cannot read it, use null.';

type Spot =
  | { kind: 'field'; field: string }
  | { kind: 'record'; table: string; field: string; index: number }
  | { kind: 'row'; table: string; index: number; columns: string[]; anchor: string };

export interface RecheckPlan {
  doc: DocumentTemplate;
  spots: { region: string; spot: Spot }[];
  /** The failed checks, as `<check id>` or `<check id>#<row>`. */
  failed: string[];
}

const checkKey = (c: { id: string; row?: number }) => `${c.id}${c.row ? `#${c.row}` : ''}`;
const keyOf = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** The value ids a check used: a rule's names, or the field a range check is on. */
function namesOf(t: FormTemplate, c: CheckResult): string[] {
  if (c.id.startsWith('range.')) return [c.id.slice(6)];
  const def = t.checks.find((x) => x.id === c.id);
  return def ? [...new Set(namesIn(parseRule(def.rule)).map((n) => n.split('.')[0]))] : [];
}

const grow = (r: NormRect, by: number): NormRect => ({ x: r.x - r.w * by, y: r.y - r.h * by, w: r.w * (1 + 2 * by), h: r.h * (1 + 2 * by) });

/** What to read again for a form's failed checks; null when nothing can be. */
export function recheckPlan(t: FormTemplate, data: FormData, checks: CheckResult[]): RecheckPlan | null {
  const failed = checks.filter((c) => c.status === 'fail');
  const regions: RegionSpec[] = [];
  const spots: RecheckPlan['spots'] = [];
  const seen = new Set<string>();
  let cells = 0;
  const add = (region: RegionSpec, spot: Spot, n: number) => {
    if (seen.has(region.id) || cells + n > MAX) return;
    seen.add(region.id);
    cells += n;
    regions.push(region);
    spots.push({ region: region.id, spot });
  };

  for (const c of failed) {
    const names = namesOf(t, c);
    const table = c.table ? t.tables.find((x) => x.id === c.table) : undefined;
    const index = (c.row ?? 0) - 1;
    const rowNames: string[] = [];
    for (const n of names) {
      const f = t.fields.find((x) => x.id === n);
      if (f?.rect && f.kind !== 'checkbox' && data.fields[n] !== null) add(fieldRecheck(f), { kind: 'field', field: n }, 1);
      else if (table && !f) rowNames.push(n);
    }
    if (!table || !table.rect || !rowNames.length) continue;
    if (table.orientation === 'columns') {
      for (const n of rowNames) {
        const f = table.fields.find((x) => x.id === n);
        if (f?.band && f.kind !== 'checkbox' && index < table.records) add(recordRecheck(table, f, index), { kind: 'record', table: table.id, field: n, index }, 1);
      }
    } else {
      const row = data.tables[table.id]?.[index];
      const r = row && rowRecheck(table, index, rowNames, row);
      if (r) add(r.region, { kind: 'row', table: table.id, index, columns: r.columns, anchor: r.anchor }, r.columns.length);
    }
  }
  if (!regions.length) return null;
  return { doc: { id: `recheck.${t.id}`, name: t.name, version: 1, systemPrompt: SYSTEM, regions }, spots, failed: failed.map(checkKey) };
}

function fieldRecheck(f: BoxField): RegionSpec {
  return {
    id: `recheck_f_${f.id}`,
    label: f.label,
    rect: grow(f.rect!, 0.1),
    maxImageSide: 1024,
    maxTokens: 60,
    prompt: `This box is from a paper form, labelled "${f.label}", and holds ${describe(f)}. Look closely and copy it exactly as written, every digit. Use null if it is blank.`,
    schema: { type: 'object', properties: { value: schemaFor(f) } },
  };
}

function recordRecheck(t: ColumnTable, f: ColumnTable['fields'][number], i: number): RegionSpec {
  const rect = t.rect!;
  const slope = t.slope ?? 0;
  const cw = t.cells.w / t.records;
  const at = (x: number, w: number, label: string): PieceSpec => ({ rect: { x, w, y: f.band!.y + slope * (x + w / 2 - rect.x), h: f.band!.h }, label });
  const x = t.cells.x + i * cw;
  return {
    id: `recheck_s_${t.id}_${f.id}_${i}`,
    label: `${t.label} ${i + 1}: ${f.label}`,
    rect: { x: rect.x, y: f.band!.y, w: rect.w, h: f.band!.h },
    pieces: [at(rect.x, t.labelW ?? t.cells.x - rect.x, 'the printed label'), at(x, cw, 'the box')],
    maxImageSide: 1024,
    maxTokens: 60,
    prompt:
      `This is one printed row of a form: the label "${f.label}" at the left, and one box to its right. ` +
      `Look closely and copy what is written in the box, every digit, as ${describe(f)}. Use null if it is blank.`,
    schema: { type: 'object', properties: { value: schemaFor(f) } },
  };
}

/**
 * One row of a row table, assumed at its printed place (rows are filled from the top),
 * with the column that tells it apart read beside the others: the key, or else the
 * leftmost. The second reading counts only if that column reads as it did the first time.
 */
function rowRecheck(t: RowTable, i: number, names: string[], row: DataRow) {
  const placed = t.columns.filter((c) => c.band);
  const anchor = placed.find((c) => c.id === t.key) ?? [...placed].sort((a, b) => a.band!.x - b.band!.x)[0];
  if (!anchor || i >= t.maxRows || keyOf(row[anchor.id]) === '' || names.includes(anchor.id)) return null;
  const cols = [anchor, ...placed.filter((c) => names.includes(c.id) && c.kind !== 'checkbox')].sort((a, b) => a.band!.x - b.band!.x);
  if (cols.length < 2) return null;
  const rect = t.rect!;
  const h = rect.h / t.maxRows;
  const y = rect.y + i * h;
  const slope = t.slope ?? 0;
  const frac = (i + 0.5) / t.maxRows;
  const pieces: PieceSpec[] = cols.map((c) => {
    const x = c.band!.x + (c.band!.lean ?? 0) * frac;
    return { rect: { x, w: c.band!.w, y: y + slope * (x + c.band!.w / 2 - rect.x), h }, label: c.label };
  });
  const region: RegionSpec = {
    id: `recheck_r_${t.id}_${i}`,
    label: `${t.label}: row ${i + 1}`,
    rect: { x: rect.x, y, w: rect.w, h },
    pieces,
    maxImageSide: 1024,
    maxTokens: 30 + 30 * cols.length,
    prompt:
      `This is one row of the "${t.label}" table on a paper form: ${cols.map((c) => `"${c.label}" (${describe(c)})`).join(', ')}, left to right. ` +
      'Look closely and copy each exactly as written, every digit. Use null for a blank cell.',
    schema: { type: 'object', properties: Object.fromEntries(cols.map((c) => [c.id, schemaFor(c)])) },
  };
  return { region, columns: cols.filter((c) => c !== anchor).map((c) => c.id), anchor: anchor.id };
}

interface Change {
  table?: string;
  index?: number;
  id: string;
  label: string;
  value: Value;
}

const valueEq = (a: Value, b: Value) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Applies a second reading where it makes a failed check pass, the fewest changed
 * values first. Each change is noted in the read's issues, so it's never silent.
 */
export function applyRecheck(t: FormTemplate, data: FormData, plan: RecheckPlan, run: ExtractionRun): { data: FormData; changed: number } {
  const defs = (table?: string): FieldDef[] => {
    if (!table) return t.fields;
    const x = t.tables.find((y) => y.id === table)!;
    return x.orientation === 'rows' ? x.columns : x.fields;
  };
  // Every second reading that differs from the first.
  const offers: Change[] = [];
  for (const { region, spot } of plan.spots) {
    const r = resultsFor(run, region)[0]?.data as Record<string, unknown> | null | undefined;
    if (!r) continue;
    const offer = (table: string | undefined, index: number | undefined, id: string, raw: unknown) => {
      const def = defs(table).find((d) => d.id === id)!;
      const { value, ok } = parseValue(def, raw);
      const was = table ? data.tables[table]?.[index!]?.[id] : data.fields[id];
      if (ok && value !== null && !valueEq(value, was ?? null)) offers.push({ table, index, id, label: def.label, value });
    };
    if (spot.kind === 'field') offer(undefined, undefined, spot.field, r.value);
    else if (spot.kind === 'record') offer(spot.table, spot.index, spot.field, r.value);
    else {
      const was = data.tables[spot.table]?.[spot.index]?.[spot.anchor];
      if (keyOf(r[spot.anchor]) !== keyOf(was)) continue; // not the same row
      for (const c of spot.columns) offer(spot.table, spot.index, c, r[c]);
    }
  }
  if (!offers.length) return { data, changed: 0 };

  const withChanges = (base: FormData, cs: Change[]): FormData => {
    const next: FormData = { ...base, fields: { ...base.fields }, tables: Object.fromEntries(Object.entries(base.tables).map(([k, rows]) => [k, rows.map((r) => ({ ...r }))])) };
    for (const c of cs) {
      if (c.table) next.tables[c.table][c.index!][c.id] = c.value;
      else next.fields[c.id] = c.value;
    }
    return next;
  };
  const failing = (d: FormData) => new Set(runChecks(t, d).filter((c) => c.status === 'fail').map(checkKey));

  let current = data;
  let fails = failing(current);
  const taken: Change[] = [];
  let left = offers;
  // Smallest sets first: one changed value, then two, then three.
  for (let size = 1; size <= 3 && left.length; size++) {
    for (const set of subsets(left, size)) {
      if (set.some((c) => taken.includes(c))) continue;
      const next = withChanges(current, set);
      const after = failing(next);
      const fixed = [...fails].filter((k) => !after.has(k));
      const broke = [...after].filter((k) => !fails.has(k));
      if (fixed.length && !broke.length) {
        current = next;
        fails = after;
        taken.push(...set);
      }
    }
    left = left.filter((c) => !taken.includes(c));
  }
  if (!taken.length) return { data, changed: 0 };
  const where = (c: Change) => (c.table ? `${t.tables.find((x) => x.id === c.table)!.label} ${c.index! + 1} ${c.label}` : c.label);
  const was = (c: Change) => (c.table ? data.tables[c.table][c.index!][c.id] : data.fields[c.id]);
  const notes = taken.map((c) => `${where(c)}: read again as ${show(c.value)} (first read ${show(was(c))})`);
  return { data: { ...current, issues: [...current.issues, ...notes] }, changed: taken.length };
}

const show = (v: Value) => (v === null ? 'blank' : typeof v === 'object' ? JSON.stringify(v) : `"${String(v)}"`);

function* subsets<T>(xs: T[], k: number, from = 0): Generator<T[]> {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = from; i <= xs.length - k; i++) for (const rest of subsets(xs, k - 1, i + 1)) yield [xs[i], ...rest];
}
