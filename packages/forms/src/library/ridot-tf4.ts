import type { FormTemplate } from '../types';
import anchors from './ridot-tf4.anchors.json';
import { base, box, check, line, r } from './shared';

// ── Nuclear Density Test of HMA (RIDOT TF4) ──
// The asphalt sibling of TF2: the same header, the plant lab density (A) and lot
// details, then up to four tests side by side. Letters A–M are the form's own and
// its formulas are printed under the labels. The test block is printed in two parts
// (B–I for locating the test, J–M and Specification for the densities) with a small
// gap between; both share the same four test columns, so they are one sideways table.

export const RIDOT_TF4: FormTemplate = {
  ...base,
  id: 'ridot-tf4',
  builtinId: 'ridot-tf4',
  name: 'Nuclear Density Test of HMA (RIDOT TF4)',
  description: 'Rhode Island DOT asphalt (HMA) compaction report: plant lab density and lot details at the top, then up to four nuclear gauge tests side by side, each the average of two readings as a percent of the plant lab density.',
  source: 'https://www.dot.ri.gov/documents/doingbusiness/materials/fieldforms/Field/302%20-%20TF4%20-%20Nuclear%20Density%20Test%20of%20HMA%20Report.pdf',
  anchors,
  fields: [
    box('residentOffice', 'Resident Office', 'text', r(0.774, 0.077, 0.143, 0.018)),
    box('itemNo', 'Item No', 'text', r(0.165, 0.1, 0.13, 0.02)),
    box('date', 'Date', 'date', r(0.775, 0.1, 0.135, 0.02)),
    box('contractNo', 'RI Contract No', 'text', r(0.215, 0.12, 0.135, 0.02)),
    box('ptsid', 'PTSID', 'text', r(0.414, 0.12, 0.09, 0.02)),
    box('fapNo', 'F.A.P. No', 'text', r(0.628, 0.12, 0.282, 0.02)),
    box('project', 'Project', 'text', r(0.215, 0.14, 0.29, 0.02)),
    box('location', 'Location', 'text', r(0.628, 0.14, 0.282, 0.02)),
    box('gaugeNo', 'Gauge No', 'text', r(0.215, 0.16, 0.29, 0.02)),
    box('dailyStd', 'Daily Std', 'text', r(0.628, 0.16, 0.282, 0.02), { hint: 'gauge standard counts, density and moisture' }),
    box('testType', 'Test type', 'choice', r(0.087, 0.192, 0.839, 0.03), { options: ['Acceptance', 'Independent', 'Info Only'] }),
    box('pavementNotes', 'Pavement Details / Notes', 'text', r(0.3, 0.221, 0.61, 0.022)),
    box('pavementType', 'Pavement Type', 'text', r(0.262, 0.243, 0.237, 0.026), { hint: 'mix type, like 9.5 mm surface' }),
    box('plantCounterNo', 'Plant / Counter No', 'text', r(0.67, 0.243, 0.256, 0.026)),
    box('A', 'A: Plant Lab Density', 'number', r(0.262, 0.269, 0.237, 0.03), { unit: 'lbf/ft³', min: 120, max: 170 }),
    box('coreNumbers', 'Core Numbers', 'text', r(0.645, 0.269, 0.281, 0.03)),
    box('lotNotes', 'Lot Details / Notes', 'text', r(0.25, 0.315, 0.66, 0.022)),
    box('lotBegin', 'Lot Begin (station)', 'text', r(0.28, 0.337, 0.219, 0.026), { hint: 'a station like 12+50' }),
    box('lotEnd', 'Lot End (station)', 'text', r(0.656, 0.337, 0.27, 0.026), { hint: 'a station like 12+50' }),
    box('lotLength', 'Total Length of Lot', 'number', r(0.306, 0.363, 0.193, 0.026), { unit: 'ft' }),
    box('minTests', 'Minimum No. Tests', 'integer', r(0.677, 0.363, 0.249, 0.026), { min: 1, max: 20 }),
    box('spec', 'Specification result', 'choice', r(0.087, 0.793, 0.839, 0.028), { options: ['Meets Spec', 'Does Not Meet Spec', 'Info Only'] }),
    box('remarks', 'Remarks', 'text', r(0.176, 0.834, 0.731, 0.046)),
    box('technician', 'Technician', 'text', r(0.088, 0.894, 0.25, 0.03)),
    box('technicianDate', 'Technician: Date', 'date', r(0.34, 0.894, 0.075, 0.03)),
    box('reviewedBy', 'Reviewed By', 'text', r(0.618, 0.894, 0.22, 0.03)),
    box('reviewedDate', 'Reviewed By: Date', 'date', r(0.84, 0.894, 0.086, 0.03)),
  ],
  tables: [
    {
      id: 'tests',
      label: 'Test Number',
      orientation: 'columns',
      rect: r(0.087, 0.422, 0.839, 0.365),
      cells: { x: 0.386, w: 0.54 },
      records: 4,
      fields: [
        line('B', 'B: Sublot Begin (station)', 'text', 0.422, 0.026, { hint: 'a station like 12+50' }),
        line('C', 'C: Length of Sublot (1500 ft or less)', 'number', 0.448, 0.03, { unit: 'ft', min: 1, max: 1500 }),
        line('D', 'D: Random #1', 'number', 0.478, 0.026, { min: 0.0001, max: 1 }),
        line('E', 'E: Random Length', 'number', 0.504, 0.027, { unit: 'ft' }),
        line('F', 'F: Random Station', 'text', 0.531, 0.026, { hint: 'a station like 12+50' }),
        line('G', 'G: Width @ Location F', 'number', 0.557, 0.026, { unit: 'ft' }),
        line('H', 'H: Random #2', 'number', 0.583, 0.027, { min: 0.0001, max: 1 }),
        line('I', 'I: Random Offset', 'number', 0.61, 0.026, { unit: 'ft' }),
        line('J', 'J: Field Nuclear Density #1', 'number', 0.648, 0.03, { unit: 'lbf/ft³', min: 100, max: 170 }),
        line('K', 'K: Field Nuclear Density #2', 'number', 0.678, 0.03, { unit: 'lbf/ft³', min: 100, max: 170 }),
        line('L', 'L: Average Density', 'number', 0.708, 0.027, { unit: 'lbf/ft³', min: 100, max: 170 }),
        line('M', 'M: % of Plant Lab Density', 'number', 0.735, 0.026, { unit: '%', min: 50, max: 120 }),
        line('specification', 'Specification', 'number', 0.761, 0.026, { unit: '%', hint: 'the required minimum percent, like 92' }),
      ],
    },
  ],
  checks: [
    check('randomLength', 'E = C × D', 'E == C * D', { table: 'tests' }),
    check('randomOffset', 'I = G × H', 'I == G * H', { table: 'tests' }),
    check('average', 'L = (J + K) ÷ 2', 'L == (J + K) / 2', { table: 'tests' }),
    check('percent', 'M = (L ÷ A) × 100', 'M == L / A * 100', { table: 'tests', tolerance: 0.6 }),
    check('meetsSpec', 'M meets the specification', 'M >= specification', { table: 'tests' }),
  ],
};
