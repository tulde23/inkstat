import { runTemplate } from '@inkstat/ocr-engine';

import { applyRecheck, documentFor, LIBRARY, readForm, recheckPlan, runChecks, templateForPhoto } from '../index';
import { oracle, pageImages, photograph, printedLines, tilt, writeTruth, type Written } from '../testing/oracle';
import { TRUTHS } from '../testing/truths';

/**
 * A second look at what failed checks point to. A small model sometimes misreads a
 * value in a pass of many and reads it right alone; the simulated reader here
 * misreads chosen values the first time it sees them (or every time, for a value
 * that really is wrong) and reads them right after.
 */

const PHOTO = tilt(1.5, 0.015, -0.01, 0.95);

async function readTwice(id: string, wrong: (w: Written) => string | null, every = false) {
  const t = LIBRARY.find((x) => x.id === id)!;
  const page = photograph(writeTruth(t, TRUTHS[id]), PHOTO);
  const { template } = templateForPhoto(t, printedLines(t, PHOTO));
  const once = new Set<Written>();
  const reader = oracle(page, t, (w) => {
    const bad = wrong(w);
    if (bad === null || (!every && once.has(w))) return w.text;
    once.add(w);
    return bad;
  });
  const run = await runTemplate(reader, pageImages, 'photo.jpg', documentFor(template));
  const first = readForm(template, run, 0);
  const plan = recheckPlan(template, first, runChecks(template, first));
  const calls = reader.calls;
  const second = plan ? applyRecheck(template, first, plan, await runTemplate(reader, pageImages, 'photo.jpg', plan.doc)) : { data: first, changed: 0 };
  const failed = runChecks(template, second.data)
    .filter((c) => c.status === 'fail')
    .map((c) => `${c.id}${c.row ? `#${c.row}` : ''}`)
    .sort();
  return { first, second, failed, plan, asked: reader.calls - calls };
}

describe('reading again what a failed check points to', () => {
  it('fixes a sideways cell misread the first time (TF4 random #1 0.3816 read as 0.38816)', async () => {
    const { first, second, failed } = await readTwice('ridot-tf4', (w) => (w.table === 'tests' && w.column === 'D' && w.index === 0 ? '0.38816' : null));
    expect(first.tables.tests[0].D).toBe(0.38816);
    expect(second.changed).toBe(1);
    expect(second.data.tables.tests[0].D).toBe(0.3816);
    expect(second.data.issues.join(' ')).toContain('read again as "0.3816" (first read "0.38816")');
    // The planted problem is on the paper: it reads the same again and stays flagged.
    expect(failed).toEqual(['meetsSpec#2']);
  });

  it('fixes a row-table cell misread the first time (pesticide total 60 read as 80)', async () => {
    const { second, failed } = await readTwice('usda-rup', (w) => (w.table === 'applications' && w.column === 'total' && w.index === 0 ? '80' : null));
    expect(second.data.tables.applications[0].total).toBe(60);
    expect(failed).toEqual(['totalFromRate#3']);
  });

  it('leaves a value that reads the same again (it may really be written so)', async () => {
    const { second, failed, asked } = await readTwice('ridot-tf4', (w) => (w.table === 'tests' && w.column === 'D' && w.index === 0 ? '0.38816' : null), true);
    expect(asked).toBeGreaterThan(0);
    expect(second.changed).toBe(0);
    expect(failed).toEqual(['meetsSpec#2', 'randomLength#1']);
  });

  it('asks nothing when every check passes but the planted ones, and keeps those', async () => {
    for (const t of LIBRARY.filter((x) => TRUTHS[x.id])) {
      const { second, failed } = await readTwice(t.id, () => null);
      expect([t.id, second.changed]).toEqual([t.id, 0]);
      expect([t.id, failed]).toEqual([t.id, [...(TRUTHS[t.id].planted ?? failed)].sort()]);
    }
  });
});
