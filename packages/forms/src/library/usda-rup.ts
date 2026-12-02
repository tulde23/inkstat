import type { FormTemplate } from '../types';
import anchors from './usda-rup.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Restricted Use Pesticide Record (USDA AMS) ──
// One application per row, 16 rows. The PDF page is stored rotated (portrait
// with /Rotate), so it was measured in its displayed, landscape orientation.
// No key column: the applicator's name, the date and the product all repeat
// down a real page. Nine columns are too many for one pass, so it is read in
// two, each beside the applicator column, joined row by row (see passesOf).

export const USDA_RUP: FormTemplate = {
  ...base,
  id: 'usda-rup',
  builtinId: 'usda-rup',
  name: 'Restricted Use Pesticide Record (USDA AMS)',
  description: 'Private applicator record of restricted use pesticide applications: applicator and certification number, date, product, EPA registration number, area, rate, total amount, location and crop.',
  source: 'https://www.ams.usda.gov/sites/default/files/media/Pesticide%20Record%20Form.pdf',
  anchors,
  fields: [
    box('notes', 'Additional Notes', 'text', r(0.118, 0.812, 0.856, 0.083)),
    box('page', 'Page', 'integer', r(0.917, 0.905, 0.057, 0.03), { min: 1 }),
  ],
  tables: [
    {
      id: 'applications',
      label: 'Applications',
      orientation: 'rows',
      rect: r(0.016, 0.148, 0.957, 0.646),
      maxRows: 16,
      columns: [
        col('applicator', 'Name and Certification Number', 'text', 0.016, 0.156, { hint: 'a name and a certification number' }),
        col('date', 'Application Date', 'date', 0.172, 0.067),
        col('product', 'Brand or Product Name', 'text', 0.239, 0.118),
        col('epaRegNo', 'EPA Registration Number', 'text', 0.357, 0.11, { hint: 'like 100-1234 or 524-308-1' }),
        col('area', 'Size of Area Treated', 'number', 0.467, 0.084, { unit: 'acres', min: 0 }),
        col('rate', 'Rate Per Unit', 'number', 0.551, 0.076, { hint: 'amount per acre, like 1.5 pt/A' }),
        col('total', 'Total Amount Applied', 'number', 0.627, 0.083, { hint: 'the amount with its unit, like 30 pt' }),
        col('location', 'Location', 'text', 0.71, 0.169),
        col('crop', 'Crop', 'text', 0.879, 0.094),
      ],
    },
  ],
  checks: [
    check('areaPositive', 'Area treated is more than zero', 'area > 0', { table: 'applications' }),
    check('totalPositive', 'Total amount applied is more than zero', 'total > 0', { table: 'applications' }),
    check('totalFromRate', 'Total amount = rate × area', 'total == rate * area', { table: 'applications' }),
  ],
};
