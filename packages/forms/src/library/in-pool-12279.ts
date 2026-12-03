import type { FormTemplate } from '../types';
import anchors from './in-pool-12279.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Pool Record of Operation (Indiana State Form 12279) ──
// Landscape, one week per sheet. Days are printed rows (Sunday–Saturday) in two
// tables: water chemistry above, operation and chemicals below. The printed day
// name is each row's key. The PDF page is stored turned 90°, so it was measured
// with the page's rotation applied.
// Limits: pH 7.2–7.8, alkalinity 80–120 ppm, cyanuric acid under 60 ppm, spa
// at most 104°F and breakpoint chlorination at CC ≥ .5 ppm are printed on the
// form; the 1.0 ppm free chlorine minimum is from 410 IAC 6-2.1 (not printed).

const ppm = (max: number) => ({ unit: 'ppm', min: 0, max });

const DAYS = { hint: 'the printed day name: Sunday to Saturday' };

export const IN_POOL_12279: FormTemplate = {
  ...base,
  id: 'in-pool-12279',
  builtinId: 'in-pool-12279',
  name: 'Pool Record of Operation (Indiana State Form 12279)',
  description:
    'Indiana swimming pool weekly log: daily disinfectant residual, pH and temperature, weekly combined chlorine, alkalinity, cyanuric acid and bacteriology, then bathers, flow, backwash and chemicals used for each day.',
  source: 'https://www.in.gov/localhealth/miamicounty/files/PoolLogSheet5-11.pdf',
  anchors,
  fields: [
    box('facility', 'Name of facility', 'text', r(0.04, 0.171, 0.338, 0.023)),
    box('weekEnding', 'Week ending date (month, day, year)', 'date', r(0.383, 0.171, 0.234, 0.023)),
    box('poolType', 'Type of pool', 'text', r(0.622, 0.171, 0.337, 0.023), {
      hint: 'indoor, outdoor, wading, wave, spa, waterslide or other pool',
    }),
    box('disinfectant', 'Name of powder / solution use for disinfection', 'text', r(0.04, 0.512, 0.92, 0.024)),
    box('additionalComments', 'Additional comments', 'text', r(0.04, 0.866, 0.92, 0.059)),
  ],
  tables: [
    {
      id: 'chemistry',
      label: 'Daily and weekly water tests',
      orientation: 'rows',
      rect: r(0.038, 0.296, 0.924, 0.187),
      key: 'day',
      maxRows: 7,
      columns: [
        col('day', 'Day', 'text', 0.038, 0.067, DAYS),
        col('residualOpening', 'Disinfectant Residual Cl2, Br2 (ppm): Opening', 'number', 0.105, 0.048, ppm(20)),
        col('residualSecond', 'Disinfectant Residual Cl2, Br2 (ppm): Second', 'number', 0.153, 0.046, ppm(20)),
        col('residualThird', 'Disinfectant Residual Cl2, Br2 (ppm): Third', 'number', 0.199, 0.045, ppm(20)),
        col('phOpening', 'pH 7.2 – 7.8: Opening', 'number', 0.245, 0.05, {
          min: 6,
          max: 9,
        }),
        col('phSecond', 'pH 7.2 – 7.8: Second', 'number', 0.295, 0.046, {
          min: 6,
          max: 9,
        }),
        col('waterTemp', 'Water Temperature (Spa ≤104°F)', 'number', 0.341, 0.079, { unit: '°F', min: 40, max: 110 }),
        col('ccFirst', 'Combined Chlorine (TC-FC=CC): First', 'number', 0.421, 0.05, ppm(10)),
        col('ccSecond', 'Combined Chlorine (TC-FC=CC): Second', 'number', 0.471, 0.057, ppm(10)),
        col('alkalinity', 'Total Alkalinity 80-120 ppm', 'number', 0.528, 0.063, ppm(400)),
        col('cyanuricAcid', 'Cyanuric Acid <60 ppm', 'number', 0.591, 0.062, ppm(200)),
        col('bacteriSample', 'Bacteriologic Test: Sample', 'text', 0.653, 0.046, { hint: 'date or sample number' }),
        col('bacteriResult', 'Bacteriologic Test: Result', 'text', 0.699, 0.045, { hint: 'e.g. Neg, Pos, Sat' }),
        col('breakpointAmount', 'Breakpoint chlorination / Superoxidation: Amount Added', 'text', 0.744, 0.074, { hint: 'amount with unit, like 4 lb' }),
        col('breakpointType', 'Breakpoint chlorination / Superoxidation: Cl2 / non-Cl2', 'choice', 0.818, 0.063, { options: ['Cl2', 'non-Cl2'] }),
        col('loggedBy', 'Name of Person Logging Entry', 'text', 0.881, 0.08, {
          hint: 'initials',
        }),
      ],
    },
    {
      id: 'operation',
      label: 'Operation and chemical usage',
      orientation: 'rows',
      rect: r(0.038, 0.648, 0.924, 0.187),
      key: 'day',
      maxRows: 7,
      columns: [
        col('day', 'Day', 'text', 0.038, 0.07, DAYS),
        col('bathers', 'Number of Bathers', 'integer', 0.108, 0.068, {
          min: 0,
          max: 5000,
        }),
        col('flowRate', 'Flow Rate (gpm)', 'number', 0.176, 0.062, {
          unit: 'gpm',
          min: 0,
          max: 10000,
        }),
        col('cleaned', 'Bottom / Walls Cleaned?', 'checkbox', 0.238, 0.063),
        col('freshWater', 'Fresh Water Added (gallons)', 'number', 0.301, 0.074, { unit: 'gal', min: 0 }),
        col('backwash', 'Filter Back Wash', 'checkbox', 0.375, 0.068),
        col('operatingPeriod', 'Operating Period of Water Recirculation (What time of day did recirculation operate – hours?)', 'text', 0.443, 0.148, {
          hint: 'hours or a time span, like 24 hrs or 6a-10p',
        }),
        col('acid', 'Chemical Usage: Acid', 'number', 0.591, 0.045, {
          min: 0,
          hint: 'pounds or gallons',
        }),
        col('sodaAsh', 'Chemical Usage: Soda Ash', 'number', 0.636, 0.063, {
          min: 0,
          hint: 'pounds or gallons',
        }),
        col('algacide', 'Chemical Usage: Algacide', 'number', 0.699, 0.056, {
          min: 0,
          hint: 'pounds or gallons',
        }),
        col('otherChemical', 'Chemical Usage: Other', 'text', 0.755, 0.057, {
          hint: 'chemical and amount',
        }),
        col('remarks', 'Remarks / Comments', 'text', 0.812, 0.149),
      ],
    },
  ],
  checks: [
    check('freeCl1', 'Opening disinfectant residual at least 1.0 ppm (410 IAC 6-2.1)', 'residualOpening >= 1', { table: 'chemistry' }),
    check('freeCl2', 'Second disinfectant residual at least 1.0 ppm (410 IAC 6-2.1)', 'residualSecond >= 1', { table: 'chemistry' }),
    check('freeCl3', 'Third disinfectant residual at least 1.0 ppm (410 IAC 6-2.1)', 'residualThird >= 1', { table: 'chemistry' }),
    check('ph1', 'Opening pH 7.2 – 7.8', 'phOpening >= 7.2 and phOpening <= 7.8', { table: 'chemistry' }),
    check('ph2', 'Second pH 7.2 – 7.8', 'phSecond >= 7.2 and phSecond <= 7.8', {
      table: 'chemistry',
    }),
    check('spaTemp', 'Water temperature at most 104°F', 'waterTemp <= 104', {
      table: 'chemistry',
    }),
    check('cc1', 'First combined chlorine below .5 ppm (else breakpoint chlorinate)', 'ccFirst < 0.5', { table: 'chemistry' }),
    check('cc2', 'Second combined chlorine below .5 ppm (else breakpoint chlorinate)', 'ccSecond < 0.5', { table: 'chemistry' }),
    check('alkalinityRange', 'Total alkalinity 80-120 ppm', 'alkalinity >= 80 and alkalinity <= 120', { table: 'chemistry' }),
    check('cyaLimit', 'Cyanuric acid below 60 ppm', 'cyanuricAcid < 60', {
      table: 'chemistry',
    }),
  ],
};
