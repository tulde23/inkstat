import type { CheckDef, FormTemplate, TableColumn } from '../types';
import anchors from './cdc-universal-temp.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Universal Temperature Log (CDC) ──
// Page 1 only (days 1–15). Each day has two printed lines, am and pm, so the log is
// one table of 30 lines, read top to bottom: line 1 is day 1 am, line 2 day 1 pm, …
// The printed day number sits across both lines, so the time tells lines apart.
// The safe range depends on the ticked unit and scale, so each range check only
// runs when both of its boxes are ticked (an unticked box isn't read, so it skips).

const reading = (id: string, label: string, x: number, w: number): TableColumn =>
  col(id, label, 'number', x, w, { unit: '°', min: -150, max: 120, hint: 'degrees on the ticked scale, may be negative' });

const RANGES: { unit: string; name: string; f: [number, number]; c: [number, number] }[] = [
  { unit: 'refrigerator', name: 'Refrigerator', f: [36, 46], c: [2, 8] },
  { unit: 'freezer', name: 'Freezer', f: [-58, 5], c: [-50, -15] },
  { unit: 'ultraCold', name: 'Ultra-cold freezer', f: [-130, -76], c: [-90, -60] },
];

const READINGS: [string, string][] = [
  ['current', 'Current'],
  ['minimum', 'Minimum'],
  ['maximum', 'Maximum'],
];

const rangeChecks: CheckDef[] = RANGES.flatMap(({ unit, name, f, c }) =>
  (
    [
      ['fahrenheit', '°F', f],
      ['celsius', '°C', c],
    ] as const
  ).flatMap(([scale, sym, [lo, hi]]) =>
    READINGS.map(([id, label]) =>
      check(`${unit}${sym === '°F' ? 'F' : 'C'}_${id}`, `${name} ${label} ${lo}${sym} to ${hi}${sym}`, `${unit} == 0 or ${scale} == 0 or (${id} >= ${lo} and ${id} <= ${hi})`, {
        table: 'log',
      }),
    ),
  ),
);

export const CDC_UNIVERSAL_TEMP: FormTemplate = {
  ...base,
  id: 'cdc-universal-temp',
  builtinId: 'cdc-universal-temp',
  name: 'Universal Temperature Log (CDC)',
  description:
    'Vaccine storage unit temperature log (CDC CS-366718-A), page 1 only: days 1–15, am and pm lines with time, initials, current, minimum and maximum temperature, and excursion. Page 2 (days 16–31) is not included.',
  source: 'https://www.cdc.gov/vaccines/media/pdfs/2026/08/Universal-Temp-Log.pdf',
  anchors,
  fields: [
    box('monthYear', 'Month/Year', 'text', r(0.14, 0.112, 0.207, 0.024), { hint: 'month and year, like Nov 2026 or 11/26' }),
    box('fahrenheit', 'Scale: Fahrenheit', 'checkbox', r(0.411, 0.115, 0.03, 0.025)),
    box('celsius', 'Scale: Celsius', 'checkbox', r(0.536, 0.115, 0.03, 0.025)),
    box('facility', 'Facility Name/Provider PIN', 'text', r(0.258, 0.143, 0.367, 0.022)),
    box('storageUnit', 'Storage Unit Name/Location', 'text', r(0.267, 0.176, 0.358, 0.022)),
    box('refrigerator', 'Refrigerator', 'checkbox', r(0.644, 0.119, 0.03, 0.026)),
    box('freezer', 'Freezer', 'checkbox', r(0.644, 0.145, 0.03, 0.025)),
    box('ultraCold', 'Ultra-cold freezer', 'checkbox', r(0.644, 0.169, 0.03, 0.026)),
  ],
  tables: [
    {
      id: 'log',
      label: 'Temperature log (days 1–15, am and pm)',
      orientation: 'rows',
      rect: r(0.079, 0.293, 0.56, 0.593),
      key: 'time',
      maxRows: 30,
      columns: [
        col('time', 'Time', 'time', 0.079, 0.093, { hint: 'time of the check; the am or pm beside it is printed' }),
        col('initials', 'Initials', 'text', 0.172, 0.094),
        reading('current', 'Current', 0.266, 0.094),
        reading('minimum', 'Minimum', 0.36, 0.092),
        reading('maximum', 'Maximum', 0.452, 0.094),
        col('excursion', 'Excursion', 'choice', 0.546, 0.093, { options: ['Yes', 'No'] }),
      ],
    },
  ],
  checks: [
    ...rangeChecks,
    check('minBelowMax', 'Minimum is not above Maximum', 'minimum <= maximum', { table: 'log' }),
  ],
};
