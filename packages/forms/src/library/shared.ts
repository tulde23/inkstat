import type { NormRect } from '@inkstat/ocr-engine';

import type { BoxField, CheckDef, FieldDef, TableColumn, TableRowField } from '../types';

/**
 * Helpers for writing built-in templates. Rects are fractions of the page,
 * measured from the printed lines of the blank PDF.
 */

export type Opts = Partial<Omit<FieldDef, 'id' | 'label' | 'kind'>>;
export const r = (x: number, y: number, w: number, h: number): NormRect => ({ x, y, w, h });
export const box = (id: string, label: string, kind: FieldDef['kind'], rect: NormRect, o: Opts = {}): BoxField => ({ id, label, kind, rect, ...o });
export const col = (id: string, label: string, kind: FieldDef['kind'], x: number, w: number, o: Opts = {}): TableColumn => ({ id, label, kind, band: { x, w }, ...o });
export const line = (id: string, label: string, kind: FieldDef['kind'], y: number, h: number, o: Opts = {}): TableRowField => ({ id, label, kind, band: { y, h }, ...o });
export const check = (id: string, label: string, rule: string, o: Partial<CheckDef> = {}): CheckDef => ({ id, label, rule, ...o });

export const base = { kind: 'form' as const, version: 1 as const, photoUri: null, createdAt: 0, updatedAt: 0 };
