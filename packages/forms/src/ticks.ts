import type { NormRect } from '@inkstat/ocr-engine';

import type { ColumnTable, FormTemplate, RowTable } from './types';

/**
 * Tick boxes measured instead of read. Asking a model "is this ticked?" box by
 * box is slow, and hopeless for a grid of hundreds (an attendance sheet, a
 * monthly checklist); the photo already says it: a ticked box has ink in it.
 * So each tick box's cell is measured for dark pixels on the phone (the inner
 * part of the cell, away from its printed border), and a cell with enough ink
 * counts as ticked. Everything else on the form is still read by the model.
 */

/** A tick box on the page: `id` names what it is (see tickId), `rect` where it is. */
export interface TickCell {
  id: string;
  rect: NormRect;
}

/** Each tick cell's share of dark pixels, 0..1, by TickCell id. */
export type Ink = Record<string, number>;

export const tickId = {
  field: (field: string) => `f:${field}`,
  /** A sideways table's tick row, record i (from 0). */
  record: (table: string, field: string, i: number) => `s:${table}:${field}:${i}`,
  /** A tick grid's column, printed row i (from 0). */
  grid: (table: string, column: string, i: number) => `g:${table}:${column}:${i}`,
};

/**
 * A cell counts as ticked when this share of its inner part is ink. Measured on the
 * UST walkthrough sample (144 cells): empty boxes 2% (median) to 4.2% (a printed
 * rule running through the cell), ticked ones 10.6% and up. Halfway between.
 */
export const TICKED = 0.07;

export const isTicked = (ink: number | undefined) => ink !== undefined && ink >= TICKED;

/**
 * A written cell with less ink than this is blank, whatever the model says it reads
 * there: small models fill empty boxes in with plausible values (next month's
 * date). On the UST sample, written dates measured 8.6% and up, empty cells 4.2% at most.
 * It doesn't carry over to every form (on the TF4 sample, "12" in a wide cell measured
 * 0.5%), so it applies only to tables marked blankByInk. None is, for now: on the
 * phone, the UST sample's photo lost 10 real dates to it for 2 made-up ones removed.
 */
export const BLANK = 0.06;

export const isBlank = (ink: number | undefined) => ink !== undefined && ink < BLANK;

/** Row tables read as a tick grid: their tick columns are measured, the rest read row by row. */
export const isGrid = (t: RowTable) => !!t.grid && t.columns.some((c) => c.kind === 'checkbox');

/**
 * Every cell measured for ink on a (lined-up) template: tick boxes, and in a sideways
 * table marked blankByInk, its written cells too (to tell blank ones from filled).
 */
export function tickCells(t: FormTemplate): TickCell[] {
  const cells: TickCell[] = [];
  for (const f of t.fields) if (f.kind === 'checkbox' && f.rect) cells.push({ id: tickId.field(f.id), rect: f.rect });
  for (const table of t.tables) {
    if (!table.rect) continue;
    if (table.orientation === 'columns') cells.push(...recordCells(table));
    else if (isGrid(table)) cells.push(...gridCells(table));
  }
  return cells;
}

function recordCells(t: ColumnTable): TickCell[] {
  const rect = t.rect!;
  const slope = t.slope ?? 0;
  const w = t.cells.w / t.records;
  return t.fields
    .filter((f) => f.band && (t.blankByInk || f.kind === 'checkbox'))
    .flatMap((f) =>
      Array.from({ length: t.records }, (_, i) => {
        const x = t.cells.x + i * w;
        return { id: tickId.record(t.id, f.id, i), rect: { x, w, y: f.band!.y + slope * (x + w / 2 - rect.x), h: f.band!.h } };
      }),
    );
}

function gridCells(t: RowTable): TickCell[] {
  const rect = t.rect!;
  const h = rect.h / t.maxRows;
  const slope = t.slope ?? 0;
  return t.columns
    .filter((c) => c.kind === 'checkbox' && c.band)
    .flatMap((c) =>
      Array.from({ length: t.maxRows }, (_, i) => {
        const frac = (i + 0.5) / t.maxRows;
        const x = c.band!.x + (c.band!.lean ?? 0) * frac;
        return { id: tickId.grid(t.id, c.id, i), rect: { x, w: c.band!.w, y: rect.y + i * h + slope * (x + c.band!.w / 2 - rect.x), h } };
      }),
    );
}
