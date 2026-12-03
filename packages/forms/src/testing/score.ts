import type { DataRow, FormData, FormTemplate, TableColumn, TableRowField, Value } from '../types';
import { parseValue } from '../values';
import type { Truth } from './oracle';

/**
 * How well a read matches the truth it was made from, cell by cell. The truth is
 * parsed the way a read is (so "10/21/26" and 2026-10-21 agree), and each cell is:
 * - right: the same value (text compared without case, spacing or punctuation);
 * - wrong: a different value;
 * - missed: written on the page, read as nothing;
 * - extra: nothing written, something read (a made-up value).
 */
export interface Score {
  right: number;
  wrong: number;
  missed: number;
  extra: number;
  /** Every cell that isn't right: where, what's written, what was read. */
  misses: { where: string; truth: Value; read: Value }[];
}

const norm = (v: Value): string => {
  if (v === null || v === undefined || v === false) return '';
  if (typeof v === 'number') return String(Math.round(v * 1e6) / 1e6);
  if (typeof v === 'string') return v.toLowerCase().replace(/[^a-z0-9]/g, '');
  return JSON.stringify(v);
};

/**
 * A time written without am or pm ("4:31" on a line where pm is printed) matches
 * either reading of it: 04:31 and 16:31 compare the same.
 */
const clock12 = (f: { kind: string }, raw: unknown, v: Value): Value =>
  f.kind === 'time' && typeof v === 'string' && typeof raw === 'string' && !/[ap]\.?m/i.test(raw) ? twelve(v) : v;
const twelve = (v: Value): Value => {
  if (typeof v !== 'string' || !/^\d{1,2}:\d{2}$/.test(v)) return v;
  const [h, m] = v.split(':').map(Number);
  return `${String(h % 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export function scoreRead(t: FormTemplate, truth: Truth, data: FormData): Score {
  const s: Score = { right: 0, wrong: 0, missed: 0, extra: 0, misses: [] };
  const cell = (where: string, f: TableColumn | TableRowField | FormTemplate['fields'][number], raw: string | boolean | undefined, read: Value | undefined) => {
    const want = raw === undefined ? null : clock12(f, raw, parseValue(f, raw).value);
    const got = raw === undefined ? (read ?? null) : clock12(f, raw, read ?? null);
    const [a, b] = [norm(want), norm(got)];
    if (a === b) {
      if (a) s.right++;
      return;
    }
    const kind = !a ? 'extra' : !b ? 'missed' : 'wrong';
    s[kind]++;
    s.misses.push({ where, truth: want, read: got });
  };

  for (const f of t.fields) cell(f.id, f, truth.fields[f.id], data.fields[f.id]);

  for (const table of t.tables) {
    const want = truth.tables[table.id] ?? [];
    const got = data.tables[table.id] ?? [];
    const cols: (TableColumn | TableRowField)[] = table.orientation === 'rows' ? table.columns : table.fields;
    // Rows of a keyed table are matched by their key; others by position.
    const key = table.orientation === 'rows' && table.key ? table.columns.find((c) => c.id === table.key) : undefined;
    const used = new Set<DataRow>();
    want.forEach((w, i) => {
      let r: DataRow | undefined;
      if (key) {
        const raw = w[key.id];
        const k = norm(clock12(key, raw, parseValue(key, raw).value));
        r = got.find((g) => !used.has(g) && norm(clock12(key, raw, g[key.id])) === k);
      } else r = got[i];
      if (r) used.add(r);
      for (const c of cols) cell(`${table.id}[${i + 1}].${c.id}`, c, w[c.id], r?.[c.id]);
    });
    // Rows read that aren't on the page.
    got
      .filter((g, i) => !used.has(g) && (key || i >= want.length))
      .forEach((g, j) => {
        for (const c of cols) cell(`${table.id}[+${j + 1}].${c.id}`, c, undefined, g[c.id]);
      });
  }
  return s;
}

/** Share of written cells read right (made-up values count against it too). */
export const accuracy = (s: Score) => s.right / Math.max(1, s.right + s.wrong + s.missed + s.extra);
