import { runTemplate, type GenerateRequest, type VisionBackend } from '@inkstat/ocr-engine';

import { documentFor, LIBRARY, mergeRuns, readForm, splitPlan, templateForPhoto } from '../index';
import { oracle, pageImages, photograph, printedLines, tilt, writeTruth } from '../testing/oracle';
import { scoreRead } from '../testing/score';
import { TRUTHS } from '../testing/truths';

/**
 * Values slipping between a pass's columns: the simulated reader answers a pass
 * as a small model did on the phone, with each value one column to the left (into
 * the key's place, for the pass's first column), but reads a one-column pass right.
 */

const PHOTO = tilt(1.5, 0.015, -0.01, 0.95);

/**
 * Moves each pass row's `from` value into `into`, as the phone's model did. With
 * `onlyFilled`, rows without a `from` value are left out (the model listed only
 * the rows with a fuel stop).
 */
function slipping(base: VisionBackend, into: string, from: string, onlyFilled = false): VisionBackend {
  return {
    ...base,
    async generate(req: GenerateRequest) {
      const out = await base.generate(req);
      const props = Object.keys((req.jsonSchema as { properties: { rows?: { items?: { properties?: object } } } }).properties.rows?.items?.properties ?? {});
      if (!props.includes(into) || !props.includes(from) || props.length < 3) return out;
      const data = JSON.parse(out.text) as { rows: Record<string, unknown>[] };
      if (onlyFilled) data.rows = data.rows.filter((r) => r[from] != null);
      for (const r of data.rows) {
        if (r[from] == null) continue;
        r[into] = r[from];
        r[from] = null;
      }
      return { ...out, text: JSON.stringify(data) };
    },
  };
}

async function read(id: string, slip?: [string, string, boolean?]) {
  const t = LIBRARY.find((x) => x.id === id)!;
  const page = photograph(writeTruth(t, TRUTHS[id]), PHOTO);
  const { template } = templateForPhoto(t, printedLines(t, PHOTO));
  const reader = slip ? slipping(oracle(page, t), ...slip) : oracle(page, t);
  const run = await runTemplate(reader, pageImages, 'photo.jpg', documentFor(template));
  const first = readForm(template, run, 0);
  const plan = splitPlan(template, run);
  if (!plan) return { first, second: first, plan };
  const again = await runTemplate(reader, pageImages, 'photo.jpg', plan.doc);
  return { first, second: readForm(plan.template, mergeRuns(run, again, plan.drop), 0), plan };
}

describe('values slipping between the columns of a pass', () => {
  it('reads a pass again a column at a time when a value isn’t what its column holds (pool: initials under Cl2 / non-Cl2)', async () => {
    const { first, second, plan } = await read('in-pool-12279', ['breakpointType', 'loggedBy']);
    expect(first.tables.chemistry[0].loggedBy).toBe(null);
    expect(plan!.drop).toEqual(['table_chemistry_breakpointAmount']);
    expect(plan!.doc.regions.map((r) => r.id).sort()).toEqual(['table_chemistry_breakpointAmount', 'table_chemistry_breakpointType', 'table_chemistry_loggedBy']);
    expect(scoreRead(LIBRARY.find((x) => x.id === 'in-pool-12279')!, TRUTHS['in-pool-12279'], second).misses).toEqual([]);
  });

  it('reads a pass again a column at a time when its keys match no other pass’s rows (IFTA: fuel stop given as the trip line)', async () => {
    const { second, plan } = await read('nd-ifta-16921', ['_key', 'fuelStop', true]);
    expect(plan!.drop).toEqual(['table_trips_fuelStop']);
    expect(scoreRead(LIBRARY.find((x) => x.id === 'nd-ifta-16921')!, TRUTHS['nd-ifta-16921'], second).misses).toEqual([]);
  });

  it('reads nothing again when no pass looks wrong', async () => {
    for (const t of LIBRARY.filter((x) => TRUTHS[x.id])) expect([t.id, (await read(t.id)).plan]).toEqual([t.id, null]);
  });
});

describe('one misread is not a slip', () => {
  it('reads nothing again for a single row whose value isn’t what its column holds', async () => {
    const t = LIBRARY.find((x) => x.id === 'in-pool-12279')!;
    const page = photograph(writeTruth(t, TRUTHS[t.id]), PHOTO);
    const { template } = templateForPhoto(t, printedLines(t, PHOTO));
    const run = await runTemplate(oracle(page, t), pageImages, 'photo.jpg', documentFor(template));
    // Only row 1's initials land under Cl2 / non-Cl2.
    const pass = run.results.find((x) => x.regionId === 'table_chemistry_breakpointAmount')!.data as { rows: Record<string, unknown>[] };
    pass.rows[0] = { ...pass.rows[0], breakpointType: pass.rows[0].loggedBy, loggedBy: null };
    expect(splitPlan(template, run)).toBe(null);
  });
});
