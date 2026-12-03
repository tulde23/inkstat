import { runTemplate } from '@inkstat/ocr-engine';

import { applyBlanks, blankPlan, documentFor, LIBRARY, readForm, templateForPhoto } from '../index';
import { oracle, pageImages, photograph, printedLines, tilt, writeTruth, type Written } from '../testing/oracle';
import { TRUTHS } from '../testing/truths';

/**
 * A second look at single values that came back blank. On a tight box the small
 * model sometimes answers "blank" for clear writing; the simulated reader here
 * answers blank (or something else) the first time it sees chosen values.
 */

type Seen = string | boolean;

const PHOTO = tilt(1.5, 0.015, -0.01, 0.95);
const TF4 = 'ridot-tf4';

async function readWithBlanks(truth: Record<string, unknown>, first: (w: Written) => Seen | null, second: (w: Written) => Seen = (w) => w.text) {
  const t = LIBRARY.find((x) => x.id === TF4)!;
  const page = photograph(writeTruth(t, { ...TRUTHS[TF4], fields: truth } as typeof TRUTHS[typeof TF4]), PHOTO);
  const { template } = templateForPhoto(t, printedLines(t, PHOTO));
  const seen = new Set<Written>();
  const reader = oracle(page, t, (w) => {
    if (seen.has(w)) return second(w);
    seen.add(w);
    return first(w) as Seen;
  });
  const data = readForm(template, await runTemplate(reader, pageImages, 'photo.jpg', documentFor(template)), 0);
  const plan = blankPlan(template, data);
  const calls = reader.calls;
  const after = plan ? applyBlanks(template, data, plan, await runTemplate(reader, pageImages, 'photo.jpg', plan.doc)) : { data, filled: 0 };
  return { data, plan, after, asked: reader.calls - calls };
}

const fields = () => ({ ...(TRUTHS[TF4].fields as Record<string, unknown>) });

describe('looking again at blank single values', () => {
  it('fills values first read as blank (TF4 gauge no and lot begin)', async () => {
    const { data, after } = await readWithBlanks(fields(), (w) => (w.field === 'gaugeNo' || w.field === 'lotBegin' ? null : w.text));
    expect(data.fields.gaugeNo).toBeNull();
    expect(data.fields.lotBegin).toBeNull();
    expect(after.filled).toBe(2);
    expect(after.data.fields.gaugeNo).toBe(fields().gaugeNo);
    expect(after.data.fields.lotBegin).toBe(fields().lotBegin);
    expect(after.data.issues).toContain(`Gauge No: blank at first, read again as "${fields().gaugeNo}"`);
  });

  it('leaves a box that is blank on the paper blank', async () => {
    const truth = fields();
    delete truth.gaugeNo;
    const { after } = await readWithBlanks(truth, (w) => w.text);
    expect(after.data.fields.gaugeNo).toBeNull();
    expect(after.filled).toBe(0);
  });

  it('asks nothing when no single value is blank', async () => {
    const { plan, asked } = await readWithBlanks(fields(), (w) => w.text);
    expect(plan).toBeNull();
    expect(asked).toBe(0);
  });

  it("doesn't take the printed label read back as the value", async () => {
    const { after } = await readWithBlanks(fields(), (w) => (w.field === 'reviewedBy' ? null : w.text), (w) => (w.field === 'reviewedBy' ? 'Reviewed By' : w.text));
    expect(after.data.fields.reviewedBy).toBeNull();
  });

  it("doesn't take a neighbour's value caught by the wider crop", async () => {
    const project = fields().project as string;
    const { after } = await readWithBlanks(fields(), (w) => (w.field === 'gaugeNo' ? null : w.text), (w) => (w.field === 'gaugeNo' ? project : w.text));
    expect(after.data.fields.gaugeNo).toBeNull();
  });
});
