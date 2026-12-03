import { resultsFor, type DocumentTemplate, type ExtractionRun, type NormRect, type RegionSpec } from '@inkstat/ocr-engine';

import { echoesLabel } from './read';
import type { BoxField, FormData, FormTemplate } from './types';
import { describe, parseValue, schemaFor } from './values';

/**
 * A second look at single values that came back blank. On a tight box the model
 * often answers "blank" for writing it reads easily with a little more of the page
 * around it. A second answer is kept only when it is a real value of the field's
 * kind; a box that really is blank reads blank again.
 */

/** Fields looked at again at most, per form (each is a model call of a second or two). */
const MAX = 12;

const SYSTEM =
  'You transcribe paper forms exactly as written, printed or handwritten. ' +
  'Copy what is written, never calculate, correct or invent a value. ' +
  'If nothing is written there, use null.';

/** How much bigger the second crop is: a share of the box's width and height on each side. */
export interface Grow {
  x: number;
  y: number;
}
// Wide rather than tall: with the printed label beside it in view, the model reads
// what is written; a taller crop only brings in the lines above and below.
export const BLANK_GROW: Grow = { x: 0.3, y: 0.35 };

export interface BlankPlan {
  doc: DocumentTemplate;
  fields: { region: string; field: string }[];
}

const keyOf = (v: unknown) => (v === null || v === undefined ? '' : String(v).toLowerCase().replace(/[^a-z0-9]/g, ''));

export const blankRegion = (id: string) => `blank_f_${id}`;

const grown = (r: NormRect, g: Grow): NormRect => {
  const x = Math.max(0, r.x - r.w * g.x);
  const y = Math.max(0, r.y - r.h * g.y);
  return { x, y, w: Math.min(1 - x, r.w * (1 + 2 * g.x)), h: Math.min(1 - y, r.h * (1 + 2 * g.y)) };
};

/** The blank single values to look at again; null when there are none. */
export function blankPlan(t: FormTemplate, data: FormData, grow: Grow = BLANK_GROW): BlankPlan | null {
  const want = t.fields.filter((f) => f.rect && f.kind !== 'checkbox' && data.fields[f.id] === null).slice(0, MAX);
  if (!want.length) return null;
  const regions = want.map((f) => blankSpec(f, grow));
  return {
    doc: { id: `blanks.${t.id}`, name: t.name, version: 1, systemPrompt: SYSTEM, regions },
    fields: want.map((f, i) => ({ region: regions[i].id, field: f.id })),
  };
}

function blankSpec(f: BoxField, grow: Grow): RegionSpec {
  return {
    id: blankRegion(f.id),
    label: f.label,
    rect: grown(f.rect!, grow),
    maxImageSide: 1024,
    maxTokens: 60,
    prompt:
      f.kind === 'choice'
        ? `This part of a paper form, "${f.label}", has these options: ${f.options?.join(', ')}. Which one is ticked, crossed, circled or written in? Use null if none.`
        : `This part of a paper form is the "${f.label}" box and holds ${describe(f)}. Look closely: it may be handwritten, small or faint, on or just above the line. Copy it exactly as written. Use null only if nothing is written there.`,
    schema: { type: 'object', properties: { value: schemaFor(f) } },
  };
}

/** Fills in the blanks the second look found, each noted in the read's issues. */
export function applyBlanks(t: FormTemplate, data: FormData, plan: BlankPlan, run: ExtractionRun): { data: FormData; filled: number } {
  const fields = { ...data.fields };
  const notes: string[] = [];
  for (const { region, field } of plan.fields) {
    const f = t.fields.find((x) => x.id === field)!;
    const raw = (resultsFor(run, region)[0]?.data as { value?: unknown } | null | undefined)?.value;
    if (raw === null || raw === undefined || (f.kind !== 'choice' && echoesLabel(raw, f))) continue;
    const { value, ok } = parseValue(f, raw);
    if (!ok || value === null) continue;
    // The same as another value on the form: the wider crop caught a neighbour.
    const k = keyOf(value);
    if (f.kind === 'text' && k.length >= 3 && t.fields.some((o) => o.id !== field && keyOf(fields[o.id]) === k)) continue;
    fields[field] = value;
    notes.push(`${f.label}: blank at first, read again as "${String(value)}"`);
  }
  if (!notes.length) return { data, filled: 0 };
  return { data: { ...data, fields, issues: [...data.issues, ...notes] }, filled: notes.length };
}
