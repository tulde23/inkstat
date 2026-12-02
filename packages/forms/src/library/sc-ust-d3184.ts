import type { FormTemplate } from '../types';
import anchors from './sc-ust-d3184.anchors.json';
import { base, box, check, line, r } from './shared';

// ── UST Walkthrough Inspection Checklist (SC DES D-3184) ──
// Page 1, the monthly (30-day) walkthrough grid. Each month is one record: the
// inspection date in the blank under the month name (printed twice, once per
// section) and the inspector's initials in each item's cell. The month columns
// differ slightly in width (0.034–0.050); the 12 cells are taken as equal across
// 0.506–0.977, which keeps every cell centre inside its printed column.
// Pages 2–4 (annual sump and handheld checks, issues log, instructions) are left out.

const item = (id: string, label: string, y: number, h: number) => line(id, label, 'checkbox', y, h, { hint: 'initials or a tick when the item was satisfactory' });

export const SC_UST_D3184: FormTemplate = {
  ...base,
  id: 'sc-ust-d3184',
  builtinId: 'sc-ust-d3184',
  name: 'UST Walkthrough Inspection Checklist (SC DES D-3184)',
  description: 'South Carolina underground storage tank monthly walkthrough: spill prevention and release detection items initialled each month, January to December.',
  source: 'https://www.des.sc.gov/sites/des/files/Library/D-3184.pdf',
  anchors,
  fields: [
    box('permitId', 'Facility Permit ID #', 'text', r(0.025, 0.247, 0.247, 0.018)),
    box('facilityName', 'Facility Name', 'text', r(0.276, 0.247, 0.274, 0.018)),
    box('inspector', 'Name of Person Conducting Inspection', 'text', r(0.554, 0.247, 0.24, 0.018)),
    box('year', 'Year', 'integer', r(0.828, 0.231, 0.147, 0.034), { min: 2000, max: 2100 }),
    box('address', 'Facility Address', 'text', r(0.025, 0.284, 0.525, 0.017)),
    box('phone', 'Phone Number', 'text', r(0.554, 0.284, 0.421, 0.017)),
  ],
  tables: [
    {
      id: 'monthly',
      label: 'Monthly inspection',
      orientation: 'columns',
      rect: r(0.023, 0.38, 0.954, 0.468),
      cells: { x: 0.506, w: 0.471 },
      // The printed item text only: the EX (example) column between it and January is left out.
      labelW: 0.437,
      blankByInk: true,
      records: 12,
      fields: [
        line('dateSpill', 'Spill Prevention Equipment: date of inspection', 'date', 0.401, 0.028, { hint: 'the date written under the month name' }),
        item('spillVisual', '1. Spill bucket visually checked for damage', 0.429, 0.03),
        item('spillLiquid', '2. Spill bucket liquid or debris removed', 0.459, 0.022),
        item('spillInterstitial', '3. Double walled spill bucket interstitial space checked', 0.481, 0.037),
        item('fillCap', '4. Fill cap secure on the fill pipe', 0.518, 0.024),
        item('fillPipe', '5. Fill pipe obstructions checked and removed', 0.542, 0.026),
        line('dateDetect', 'Release Detection Equipment: date of inspection', 'date', 0.59, 0.021, { hint: 'the date written under the month name' }),
        item('atg', '6. ATG operating with no alarms or unusual conditions', 0.611, 0.035),
        item('lldLights', '7. Line leak detection: warning or alarm lights checked', 0.646, 0.023),
        item('lldConditions', '8. Line leak detection: unusual operating conditions documented', 0.669, 0.037),
        item('sir', '9. SIR results submitted to a 3rd party', 0.706, 0.035),
        item('interstitial', '10. Interstitial monitoring checked for alarms', 0.741, 0.04),
        item('alarms', '11. Alarms investigated and resolved', 0.781, 0.037),
        item('records', '12. All leak detection records kept', 0.818, 0.03),
      ],
    },
  ],
  checks: [
    check('spillChecked', 'Spill bucket checked for damage every month', 'spillVisual == 1', { table: 'monthly' }),
    check('fillCapChecked', 'Fill cap checked every month', 'fillCap == 1', { table: 'monthly' }),
    check('atgChecked', 'ATG checked with no alarms every month', 'atg == 1', { table: 'monthly' }),
    check('lldChecked', 'Line leak detector lights checked every month', 'lldLights == 1', { table: 'monthly' }),
    check('recordsKept', 'Leak detection records kept every month', 'records == 1', { table: 'monthly' }),
  ],
};
