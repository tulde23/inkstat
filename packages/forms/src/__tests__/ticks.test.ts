import { runTemplate } from '@inkstat/ocr-engine';

import { base, box, col, r } from '../library/shared';
import { documentFor, LIBRARY, passesOf, readForm, tickCells, type FormTemplate, type Ink, type RowTable } from '../index';
import { oracle, pageImages, writeTruth, type Truth, type Written } from '../testing/oracle';
import { TRUTHS } from '../testing/truths';

/**
 * Tick boxes measured for ink instead of read: the same data as asking the model,
 * with fewer questions. The "measurement" here is the made-up page itself: a
 * cell where the truth has a tick or writing gets 12% ink, an empty one 1%.
 */
function measure(t: FormTemplate, page: Written[]): Ink {
  const ink: Ink = {};
  for (const cell of tickCells(t)) {
    const [kind, a, b, i] = cell.id.split(':');
    const hit = page.find((w) =>
      kind === 'f' ? w.field === a : w.table === a && w.column === b && w.index === Number(i),
    );
    // A tick or anything written leaves ink; an empty or unticked cell almost none.
    ink[cell.id] = hit && hit.text !== false ? 0.12 : 0.01;
  }
  return ink;
}

async function both(t: FormTemplate, truth: Truth) {
  const page = writeTruth(t, truth);
  const asked = await runTemplate(oracle(page, t), pageImages, 'photo.jpg', documentFor(t));
  const planned = documentFor(t, { ink: true });
  const measured = await runTemplate(oracle(page, t), pageImages, 'photo.jpg', planned);
  return {
    asked: readForm(t, asked, 0),
    measured: readForm(t, measured, 0, measure(t, page)),
    regions: { asked: documentFor(t).regions.length, measured: planned.regions.length },
  };
}

describe('tick boxes measured for ink', () => {
  it('reads the UST walkthrough’s ticks the same as the model, asking only about dates', async () => {
    const t = LIBRARY.find((x) => x.id === 'sc-ust-d3184')!;
    const { asked, measured, regions } = await both(t, TRUTHS[t.id]);
    // A blank tick box: the model says it's blank (null), the ink says it isn't ticked (false).
    const unticked = (rows: Record<string, unknown>[]) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v ?? false])));
    expect(unticked(measured.tables.monthly)).toEqual(unticked(asked.tables.monthly));
    expect(measured.fields).toEqual(asked.fields);
    expect(regions.measured).toBeLessThan(regions.asked);
  });

  it('reads a tick grid row by row: each name with its own ticks', async () => {
    const t: FormTemplate = {
      ...base,
      id: 'grid-test',
      name: 'Attendance',
      fields: [box('site', 'Site', 'text', r(0.1, 0.05, 0.5, 0.04)), box('closed', 'Closed today', 'checkbox', r(0.7, 0.05, 0.04, 0.04))],
      tables: [
        {
          id: 'kids',
          label: 'Attendance',
          orientation: 'rows',
          grid: true,
          rect: r(0.1, 0.2, 0.8, 0.5),
          key: 'name',
          maxRows: 5,
          columns: [col('name', 'Name', 'text', 0.1, 0.35), col('d1', 'Day 1', 'checkbox', 0.45, 0.15), col('d2', 'Day 2', 'checkbox', 0.6, 0.15), col('d3', 'Day 3', 'checkbox', 0.75, 0.15)],
        },
      ],
      checks: [],
    };
    const truth: Truth = {
      fields: { site: 'Oak St', closed: false },
      tables: {
        kids: [
          { name: 'A. B.', d1: true, d2: false, d3: true },
          { name: 'C. D.', d1: false, d2: true, d3: true },
          { name: 'E. F.', d1: true, d2: true, d3: false },
        ],
      },
    };
    const page = writeTruth(t, truth);
    const run = await runTemplate(oracle(page, t), pageImages, 'photo.jpg', documentFor(t, { ink: true }));
    const data = readForm(t, run, 0, measure(t, page));
    expect(data.fields).toEqual({ site: 'Oak St', closed: false });
    expect(data.tables.kids).toEqual(truth.tables.kids);
    // One small question per printed row (for the name), none for the 15 tick boxes.
    expect(run.results.filter((x) => x.regionId.startsWith('grid_')).length).toBe(5);
  });
});

describe('wide tables without a key', () => {
  const rup = LIBRARY.find((t) => t.id === 'usda-rup')!.tables[0] as RowTable;

  it('are read in passes of five beside the leftmost column', () => {
    const passes = passesOf(rup);
    expect(passes).toHaveLength(2);
    for (const p of passes) {
      expect(p.byPosition).toBe(true);
      expect(p.key!.id).toBe('applicator');
      expect(p.cols.length).toBeLessThanOrEqual(4);
    }
    expect(passes.flatMap((p) => p.cols.map((c) => c.id)).sort()).toEqual(rup.columns.filter((c) => c.id !== 'applicator').map((c) => c.id).sort());
  });

  it('leave narrow tables in one pass', () => {
    expect(passesOf({ ...rup, columns: rup.columns.slice(0, 5) })).toEqual([{ key: null, cols: rup.columns.slice(0, 5) }]);
  });
});

describe('blank cells by ink', () => {
  it('measures written cells only in tables marked blankByInk', () => {
    const ust = LIBRARY.find((t) => t.id === 'sc-ust-d3184')!;
    const ids = (t: FormTemplate) => tickCells(t).map((c) => c.id);
    expect(ids(ust).some((c) => c.includes(':date'))).toBe(false);
    const marked = { ...ust, tables: ust.tables.map((x) => (x.orientation === 'columns' ? { ...x, blankByInk: true } : x)) };
    expect(ids(marked).some((c) => c.includes(':date'))).toBe(true);
  });
});
