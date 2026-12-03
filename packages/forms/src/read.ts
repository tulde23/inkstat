import { resultsFor, type DocumentTemplate, type ExtractionRun, type FieldSchema, type PieceSpec, type RegionSpec } from '@inkstat/ocr-engine';

import { isBlank, isGrid, isTicked, tickId, type Ink } from './ticks';
import type { ColumnTable, DataRow, FormData, FormTemplate, RowTable, TableColumn, Value } from './types';
import { describe, parseValue, schemaFor } from './values';

/**
 * Reading a form with its template. Lessons from scorebooks carry over:
 * - each single field is read from its own small box, enlarged;
 * - a table is read in strips, and each column beside the key column in its own
 *   narrow pass (one wide image of many columns loses values and shifts rows);
 * - a sideways table (one record per column) is read one printed row at a time,
 *   with its printed label, so the model always knows which value it is reading.
 */

const SYSTEM =
  'You transcribe paper forms exactly as written, printed or handwritten. ' +
  'Copy numbers digit for digit and never calculate, correct or invent a value. ' +
  'If a box is blank or you cannot read it, use null.';

export const fieldRegion = (id: string) => `field_${id}`;
export const passRegion = (table: string, column: string) => `table_${table}_${column}`;
export const rowRegion = (table: string, field: string) => `table_${table}_${field}`;
export const gridRegion = (table: string, row: number) => `grid_${table}_${row}`;

const KEY = '_key';

export interface Pass {
  /** The column that tells rows apart, read beside the others; none when the table has no key. */
  key: TableColumn | null;
  cols: TableColumn[];
  /** No real key: `key` is the leftmost column, read in every pass to keep the model on its row, and passes are joined row by row. */
  byPosition?: boolean;
}

/** More columns than this, with no key, and a table is split into passes (one wide pass comes back empty). */
const WIDE = 6;

/**
 * The passes a row table is read in. With a key column: the key plus two neighbouring
 * columns at a time (a lone column whose value repeats down the page, like a date,
 * gets its rows run together by small models; a neighbour with differing values keeps
 * them apart). Without one: every column at once, or for a wide table, the leftmost
 * column plus four others at a time, joined back row by row.
 */
export function passesOf(t: RowTable): Pass[] {
  const placed = t.columns.filter((c) => c.band);
  const key = placed.find((c) => c.id === t.key) ?? null;
  if (!key && placed.length > WIDE) {
    const [anchor, ...others] = [...placed].sort((a, b) => a.band!.x - b.band!.x);
    const n = Math.ceil(others.length / 4);
    const size = Math.ceil(others.length / n);
    return Array.from({ length: n }, (_, i) => ({ key: anchor, cols: others.slice(i * size, (i + 1) * size), byPosition: true }));
  }
  if (!key) return placed.length ? [{ key: null, cols: placed }] : [];
  const rest = placed.filter((c) => c !== key && !t.single?.includes(c.id)).sort((a, b) => a.band!.x - b.band!.x);
  const alone = placed.filter((c) => c !== key && t.single?.includes(c.id)).map((c) => ({ key, cols: [c] }));
  const groups: TableColumn[][] = [];
  for (let i = 0; i < rest.length; i += 2) groups.push(rest.slice(i, i + 2));
  // A last column on its own joins the group before it.
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(groups.pop()![0]);
  return [...groups.map((cols) => ({ key, cols })), ...alone];
}

function rowTableRegions(t: RowTable): RegionSpec[] {
  if (!t.rect) return [];
  return passesOf(t).map(({ key, cols }): RegionSpec => {
    const all = key ? [key, ...cols] : cols;
    const properties: Record<string, FieldSchema> = {};
    for (const c of all) properties[c === key ? KEY : c.id] = schemaFor(c);
    const what = all.map((c) => describe(c)).join('; ');
    return {
      id: key ? passRegion(t.id, cols[0].id) : passRegion(t.id, 'all'),
      label: `${t.label}: ${key ? cols.map((c) => c.label).join(', ') : 'all columns'}`,
      rect: t.rect!,
      columns: all.map((c) => ({ ...c.band!, label: c.label })).sort((a, b) => a.x - b.x),
      joinColumns: true,
      slope: t.slope,
      tiles: { targetAspect: 1.2, overlap: 0.1, minRows: 1, maxRows: Math.max(1, Math.ceil(t.maxRows / 3)) },
      maxImageSide: 2048,
      maxTokens: 60 + 40 * Math.min(t.maxRows, 12) * all.length,
      prompt:
        `These are rows of the "${t.label}" table on a paper form, columns left to right: ${what}. ` +
        'Give one item for every filled-in row, top to bottom, with each column as written on that row. ' +
        'Keep every row separate, even when a value is the same as the row above. ' +
        'Use null for a blank cell. Skip empty rows and printed headings.',
      schema: { type: 'object', properties: { rows: { type: 'array', maxItems: t.maxRows, items: { type: 'object', properties } } } },
    };
  });
}

/**
 * One printed row of a sideways table as pieces: its label, then each record's
 * cell, each cropped at its own height (rows of a turned photo slope), joined
 * side by side into one image.
 */
export function rowPieces(t: ColumnTable, band: { y: number; h: number }): PieceSpec[] {
  const rect = t.rect!;
  const slope = t.slope ?? 0;
  const at = (x: number, w: number, label: string): PieceSpec => ({
    rect: { x, w, y: band.y + slope * (x + w / 2 - rect.x), h: band.h },
    label,
  });
  const cw = t.cells.w / t.records;
  return [
    at(rect.x, t.labelW ?? t.cells.x - rect.x, 'the printed label'),
    ...Array.from({ length: t.records }, (_, i) => at(t.cells.x + i * cw, cw, `box ${i + 1}`)),
  ];
}

function columnTableRegions(t: ColumnTable, ink: boolean): RegionSpec[] {
  if (!t.rect) return [];
  return t.fields
    .filter((f) => f.band && !(ink && f.kind === 'checkbox'))
    .map((f) => ({
      id: rowRegion(t.id, f.id),
      label: `${t.label}: ${f.label}`,
      rect: { x: t.rect!.x, y: f.band!.y, w: t.rect!.w, h: f.band!.h },
      pieces: rowPieces(t, f.band!),
      maxImageSide: 1536,
      maxTokens: 30 + 25 * t.records,
      prompt:
        `This is one printed row of a form. The label at the left says "${f.label}". ` +
        `To its right are ${t.records} boxes, numbered 1 to ${t.records} from left to right. ` +
        `Give what is written in each box, in order, as ${describe(f)}. Use null for a blank box.`,
      schema: { type: 'object', properties: { values: { type: 'array', maxItems: t.records, items: schemaFor(f) } } },
    }));
}

/**
 * A tick grid's printed row i: its columns other than ticks (the name, usually),
 * each cell cropped and joined side by side, read on their own.
 */
function gridRegions(t: RowTable): RegionSpec[] {
  const rect = t.rect!;
  const cols = t.columns.filter((c) => c.band && c.kind !== 'checkbox').sort((a, b) => a.band!.x - b.band!.x);
  if (!cols.length) return [];
  const h = rect.h / t.maxRows;
  const slope = t.slope ?? 0;
  return Array.from({ length: t.maxRows }, (_, i): RegionSpec => {
    const y = rect.y + i * h;
    const pieces: PieceSpec[] = cols.map((c) => ({ rect: { x: c.band!.x, w: c.band!.w, y: y + slope * (c.band!.x + c.band!.w / 2 - rect.x), h }, label: c.label }));
    return {
      id: gridRegion(t.id, i),
      label: `${t.label}: row ${i + 1}`,
      rect: { x: rect.x, y, w: rect.w, h },
      pieces,
      maxImageSide: 1024,
      maxTokens: 30 + 30 * cols.length,
      prompt:
        `This is one row of the "${t.label}" table on a paper form: ${cols.map((c) => `"${c.label}" (${describe(c)})`).join(', ')}, left to right. ` +
        'Copy each exactly as written. Use null for a blank cell.',
      schema: { type: 'object', properties: Object.fromEntries(cols.map((c) => [c.id, schemaFor(c)])) },
    };
  });
}

/**
 * The engine's reading plan for a form template. With `ink`, tick boxes are left
 * out: they're measured on the photo instead (ticks.ts) and passed to readForm.
 */
export function documentFor(t: FormTemplate, { ink = false }: { ink?: boolean } = {}): DocumentTemplate {
  const regions: RegionSpec[] = [];
  for (const f of t.fields) {
    if (!f.rect || (ink && f.kind === 'checkbox')) continue;
    regions.push({
      id: fieldRegion(f.id),
      label: f.label,
      rect: f.rect,
      maxImageSide: 1024,
      maxTokens: 60,
      prompt:
        f.kind === 'checkbox'
          ? `This box is from a paper form, labelled "${f.label}". Is it ticked, crossed or filled in?`
          : f.kind === 'choice'
            ? `This part of a paper form, "${f.label}", has these options: ${f.options?.join(', ')}. Which one is ticked, crossed, circled or written in? Use null if none.`
            : `This box is from a paper form and holds ${describe(f)}. Copy it exactly as written. Use null if it is blank.`,
      schema: { type: 'object', properties: { value: schemaFor(f) } },
    });
  }
  for (const table of t.tables) {
    if (table.orientation === 'columns') regions.push(...columnTableRegions(table, ink));
    else regions.push(...(ink && isGrid(table) && table.rect ? gridRegions(table) : rowTableRegions(table)));
  }
  return { id: `form.${t.id}`, name: t.name, version: 1, systemPrompt: SYSTEM, regions };
}

const keyOf = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

function readRowTable(t: RowTable, run: ExtractionRun, issues: string[]): DataRow[] {
  const byId = Object.fromEntries(t.columns.map((c) => [c.id, c]));
  const empty = (): DataRow => Object.fromEntries(t.columns.map((c) => [c.id, null]));
  const put = (row: DataRow, col: TableColumn, raw: unknown, where: string) => {
    if (row[col.id] !== null) return; // first strip that read it wins (strips overlap)
    const { value, ok } = parseValue(col, raw);
    if (!ok) issues.push(`${where} ${col.label}: "${String(raw)}" isn't ${describe(col)}`);
    row[col.id] = value;
  };

  const passes = passesOf(t);
  if (passes[0]?.byPosition) return readByPosition(t, passes, run, issues, empty, put);
  const keyed = passes.length > 0 && passes[0].key !== null;

  if (!keyed) {
    // One pass of every column: rows in reading order; overlapping strips repeat a row exactly.
    const out: DataRow[] = [];
    const seen = new Set<string>();
    for (const tile of resultsFor(run, passRegion(t.id, 'all'))) {
      const rows = (tile.data as { rows?: Record<string, unknown>[] } | null)?.rows;
      if (!rows) {
        issues.push(`${t.label}: strip ${tile.tileIndex + 1} couldn't be read`);
        continue;
      }
      for (const r of rows) {
        const sig = JSON.stringify(t.columns.map((c) => r[c.id] ?? null));
        if (seen.has(sig) || t.columns.every((c) => r[c.id] == null)) continue;
        seen.add(sig);
        const row = empty();
        for (const c of t.columns) put(row, c, r[c.id], `${t.label} row ${out.length + 1}`);
        out.push(row);
      }
    }
    return out;
  }

  // Keyed: each pass gives (key, value) items, matched to rows by the key. Small models
  // sometimes run several rows' keys together ("Chili Rice Turkey stock"), leave the key
  // out, or copy a printed heading as if it were a row; each is handled below.
  const printed = new Set([t.label, ...t.columns.map((c) => c.label)].map(keyOf));
  type Item = { k: string; key: unknown; raw: unknown };
  // One list of (key, value) items per column, from its pass.
  const items = passes.flatMap(({ cols }) => {
    const lists = cols.map((col) => ({ col, list: [] as Item[] }));
    for (const tile of resultsFor(run, passRegion(t.id, cols[0].id))) {
      const rows = (tile.data as { rows?: Record<string, unknown>[] } | null)?.rows;
      if (!rows) {
        issues.push(`${t.label} ${cols.map((c) => c.label).join(', ')}: strip ${tile.tileIndex + 1} couldn't be read`);
        continue;
      }
      for (const r of rows) {
        let k = keyOf(r[KEY]);
        if (printed.has(k) || k === 'null') k = '';
        for (const { col, list } of lists) {
          const raw = r[col.id] ?? null;
          if (!k && raw === null) continue;
          // The same row again where strips overlap.
          if (k && list.some((x) => x.k === k)) continue;
          list.push({ k, key: r[KEY], raw });
        }
      }
    }
    return lists;
  });

  // Row order: from the pass that told the most rows apart, then any rows only others saw.
  const keysOf = (list: Item[]) => [...new Set(list.map((x) => x.k).filter(Boolean))];
  const best = items.reduce((a, b) => (keysOf(b.list).length > keysOf(a.list).length ? b : a), items[0]);
  const order = keysOf(best.list);
  const lumped = (k: string) => order.filter((o) => o !== k && k.includes(o)).length >= 2;
  for (const { list } of items) for (const k of keysOf(list)) if (!order.includes(k) && !lumped(k)) order.push(k);

  const rows = new Map<string, DataRow>();
  const keyCol = byId[t.key!];
  for (const k of order) {
    const row = empty();
    const first = items.flatMap((x) => x.list).find((x) => x.k === k)!;
    put(row, keyCol, first.key, `${t.label} row ${rows.size + 1}`);
    rows.set(k, row);
  }
  // No keys read at all: as many rows as the fullest pass, filled by position.
  if (!rows.size) {
    const n = Math.max(0, ...items.map((x) => x.list.filter((i) => i.raw !== null).length));
    for (let i = 0; i < n; i++) rows.set(`#${i}`, empty());
  }

  for (const { col, list } of items) {
    const loose: Item[] = [];
    for (const x of list) {
      const row = rows.get(x.k);
      if (row) put(row, col, x.raw, `${t.label} "${String(x.key)}"`);
      else if (x.raw !== null) loose.push(x);
    }
    if (!loose.length) continue;
    // Values read without their row's key: top to bottom onto the rows still missing this
    // column, when that is unambiguous; otherwise say so rather than guess.
    // A whole column's worth (one value per row still open) is unambiguous even when
    // some keys were run together.
    const open = [...rows.values()].filter((r) => r[col.id] === null);
    if ((loose.every((x) => !x.k) && loose.length <= open.length) || loose.length === open.length) {
      loose.forEach((x, i) => put(open[i], col, x.raw, `${t.label} row ${i + 1}`));
      issues.push(`${t.label} ${col.label}: matched to rows by position (the ${keyCol.label.toLowerCase()} wasn't read beside it)`);
    } else {
      issues.push(`${t.label} ${col.label}: couldn't tell which row ${loose.map((x) => `"${String(x.raw)}"`).join(', ')} belong${loose.length === 1 ? 's' : ''} to`);
    }
  }
  return [...rows.values()];
}

/**
 * A wide table without a key, read in several passes that each repeat its leftmost column:
 * each pass's rows in reading order, then joined row by row.
 */
function readByPosition(
  t: RowTable,
  passes: Pass[],
  run: ExtractionRun,
  issues: string[],
  empty: () => DataRow,
  put: (row: DataRow, col: TableColumn, raw: unknown, where: string) => void,
): DataRow[] {
  const read = passes.map(({ key, cols }) => {
    const out: Record<string, unknown>[] = [];
    const seen = new Set<string>();
    for (const tile of resultsFor(run, passRegion(t.id, cols[0].id))) {
      const rows = (tile.data as { rows?: Record<string, unknown>[] } | null)?.rows;
      if (!rows) {
        issues.push(`${t.label} ${cols.map((c) => c.label).join(', ')}: strip ${tile.tileIndex + 1} couldn't be read`);
        continue;
      }
      for (const r of rows) {
        const values = [r[KEY] ?? null, ...cols.map((c) => r[c.id] ?? null)];
        const sig = JSON.stringify(values);
        // Empty rows, and the same row again where strips overlap.
        if (values.every((v) => v === null) || seen.has(sig)) continue;
        seen.add(sig);
        out.push(r);
      }
    }
    return { key: key!, cols, rows: out };
  });
  const n = Math.max(0, ...read.map((p) => p.rows.length));
  if (read.some((p) => p.rows.length !== n))
    issues.push(`${t.label}: the columns were read in parts that found ${read.map((p) => p.rows.length).join(' and ')} rows; check the rows line up`);
  return Array.from({ length: n }, (_, i) => {
    const row = empty();
    for (const { key, cols, rows } of read) {
      const r = rows[i];
      if (!r) continue;
      put(row, key, r[KEY], `${t.label} row ${i + 1}`);
      for (const c of cols) put(row, c, r[c.id], `${t.label} row ${i + 1}`);
    }
    return row;
  });
}

/** A tick grid: each printed row's other columns as read, its ticks as measured; empty rows left out. */
function readGrid(t: RowTable, run: ExtractionRun, issues: string[], ink: Ink): DataRow[] {
  const out: DataRow[] = [];
  for (let i = 0; i < t.maxRows; i++) {
    const row: DataRow = Object.fromEntries(t.columns.map((c) => [c.id, null as Value]));
    const [r] = resultsFor(run, gridRegion(t.id, i));
    const data = (r?.data ?? {}) as Record<string, unknown>;
    for (const c of t.columns) {
      if (c.kind === 'checkbox') {
        row[c.id] = isTicked(ink[tickId.grid(t.id, c.id, i)]);
        continue;
      }
      const raw = data[c.id] ?? null;
      const { value, ok } = parseValue(c, raw);
      if (!ok) issues.push(`${t.label} row ${i + 1} ${c.label}: "${String(raw)}" isn't ${describe(c)}`);
      row[c.id] = value;
    }
    if (Object.values(row).some((v) => v !== null && v !== false)) out.push(row);
  }
  return out;
}

/**
 * Whether a value read is the printed row label rather than an entry: the form's
 * letter ("D"), the label ("Spill Prevention Equipment: date of inspection") or the
 * printed wording, shortened or with its range ("Random # 1 (0.0001 - 1.0000):").
 */
export function echoesLabel(raw: unknown, f: { id: string; label: string }): boolean {
  const k = keyOf(raw);
  if (!k || /^\d/.test(k)) return false;
  if (k === keyOf(f.id) || k === keyOf(f.label)) return true;
  const words = keyOf(f.label.replace(/^[A-Z]{1,2}:\s*/, ''));
  if (words.length < 4 || k.length < 4) return false;
  return k.startsWith(words.slice(0, 8)) || words.startsWith(k.slice(0, 8)) || keyOf(f.label).includes(k);
}

function readColumnTable(t: ColumnTable, run: ExtractionRun, issues: string[], ink?: Ink): DataRow[] {
  const records: DataRow[] = Array.from({ length: t.records }, () => Object.fromEntries(t.fields.map((f) => [f.id, null as Value])));
  for (const f of t.fields) {
    if (ink && f.kind === 'checkbox') {
      for (let i = 0; i < t.records; i++) records[i][f.id] = isTicked(ink[tickId.record(t.id, f.id, i)]);
      continue;
    }
    const [r] = resultsFor(run, rowRegion(t.id, f.id));
    if (!r) continue;
    const values = (r.data as { values?: unknown[] } | null)?.values;
    if (!values) {
      issues.push(`${t.label} ${f.label}: couldn't be read`);
      continue;
    }
    // Small models sometimes start with the row's printed label, as if it were box 1,
    // at times split in two ("D", then "Random # 1 (0.0001 - 1.00000):").
    for (let n = 0; n < 2 && values.length && echoesLabel(values[0], f); n++) values.shift();
    values.slice(0, t.records).forEach((raw, i) => {
      // An empty cell (no ink) is blank, whatever the model made of it.
      if (ink && t.blankByInk && isBlank(ink[tickId.record(t.id, f.id, i)])) return;
      const { value, ok } = parseValue(f, raw);
      if (!ok) issues.push(`${t.label} ${i + 1} ${f.label}: "${String(raw)}" isn't ${describe(f)}`);
      records[i][f.id] = value;
    });
  }
  // Records with nothing written after the last one used are left out (a form with room
  // for 4 tests, 2 done); one left empty in between keeps its place, so record n stays
  // the nth column on the page.
  const used = (rec: DataRow) => Object.values(rec).some((v) => v !== null && v !== false);
  let n = records.length;
  while (n > 0 && !used(records[n - 1])) n--;
  return records.slice(0, n);
}

/**
 * What the photo says, as data, from an extraction run of documentFor(t). `ink` is
 * each tick box's measured ink (ticks.ts), when the run was planned with `ink`.
 */
export function readForm(t: FormTemplate, run: ExtractionRun, now = Date.now(), ink?: Ink): FormData {
  const issues: string[] = [];
  const fields: Record<string, Value> = {};
  for (const f of t.fields) {
    fields[f.id] = null;
    if (!f.rect) continue;
    if (ink && f.kind === 'checkbox') {
      fields[f.id] = isTicked(ink[tickId.field(f.id)]);
      continue;
    }
    const [r] = resultsFor(run, fieldRegion(f.id));
    if (!r) continue;
    if (!r.data) {
      issues.push(`${f.label}: couldn't be read`);
      continue;
    }
    let raw = (r.data as { value?: unknown }).value;
    // The printed label read back as the value ("STATION (Climatological)"): nothing written.
    if (f.kind !== 'checkbox' && f.kind !== 'choice' && echoesLabel(raw, f)) raw = null;
    const { value, ok } = parseValue(f, raw);
    if (!ok) issues.push(`${f.label}: "${String(raw)}" isn't ${describe(f)}`);
    fields[f.id] = value;
  }
  const tables: Record<string, DataRow[]> = {};
  for (const table of t.tables) {
    tables[table.id] =
      table.orientation === 'columns'
        ? readColumnTable(table, run, issues, ink)
        : ink && isGrid(table) && table.rect
          ? readGrid(table, run, issues, ink)
          : readRowTable(table, run, issues);
  }
  return { template: { id: t.id, name: t.name }, source: run.sourceUri, readAt: now, fields, tables, issues };
}
