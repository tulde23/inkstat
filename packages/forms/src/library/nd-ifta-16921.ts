import type { FormTemplate, RowTable } from '../types';
import anchors from './nd-ifta-16921.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Individual Vehicle Distance and Fuel Report (North Dakota SFN 16921) ──
// Landscape. One trip log for one unit per month: each printed row is one line of a
// trip (A origin, B a highway to a jurisdiction line, C destination) with the
// odometer there, the miles run in that jurisdiction, and any fuel bought. Fuel stops
// share the trip rows; the form has no separate fuel table. Below it, five blocks of
// four rows give the miles and fuel per jurisdiction, the figures for the IFTA return.

const perJurisdiction = (n: number, x: number): RowTable => ({
  id: `jurisdictions${n}`,
  label: `Total miles and fuel per jurisdiction (block ${n})`,
  orientation: 'rows',
  rect: r(x, 0.803, x === 0.787 ? 0.19 : 0.186, 0.108),
  key: 'jurisdiction',
  maxRows: 4,
  columns: [
    col('jurisdiction', 'Jurisdiction', 'text', x, 0.045, { hint: 'a two-letter state or province code, like ND' }),
    col('miles', 'Miles', 'integer', x + 0.046, 0.072, { unit: 'mi', min: 0, max: 20000 }),
    col('fuel', 'Fuel', 'number', x + 0.119, x === 0.787 ? 0.071 : 0.067, { unit: 'gal', min: 0, max: 5000 }),
  ],
});

export const ND_IFTA_16921: FormTemplate = {
  ...base,
  id: 'nd-ifta-16921',
  builtinId: 'nd-ifta-16921',
  name: 'Individual Vehicle Distance and Fuel Report (North Dakota SFN 16921)',
  description: 'IFTA/IRP trip log for one truck: each trip line with its jurisdiction, odometer reading, miles and fuel bought, the month’s odometer totals, and the miles and fuel per state or province.',
  source: 'https://www.dot.nd.gov/forms/sfn16921.pdf',
  anchors,
  fields: [
    box('unitNo', 'Unit #', 'text', r(0.862, 0.056, 0.112, 0.024)),
    box('carrierName', 'Carrier Name', 'text', r(0.025, 0.119, 0.541, 0.024)),
    box('monthYear', 'Month/Year', 'text', r(0.57, 0.119, 0.178, 0.024), { hint: 'month and year, like 10/26' }),
    box('endOdometer', 'Ending Odometer Reading', 'integer', r(0.752, 0.119, 0.223, 0.024), { unit: 'mi' }),
    box('totalOdometerMiles', 'Total Odometer Miles', 'integer', r(0.57, 0.145, 0.178, 0.04), { unit: 'mi', min: 0 }),
    box('beginOdometer', 'Beginning Odometer Reading', 'integer', r(0.752, 0.163, 0.223, 0.024), { unit: 'mi' }),
    box('totalTripMiles', 'Total Trip Miles', 'integer', r(0.597, 0.701, 0.064, 0.026), { unit: 'mi', min: 0 }),
    box('totalFuelVolume', 'Total Fuel Volume', 'number', r(0.857, 0.701, 0.066, 0.026), { unit: 'gal', min: 0 }),
    box('driverName', 'Driver Name (printed)', 'text', r(0.142, 0.914, 0.352, 0.027)),
    box('driverSignature', 'Driver Signature', 'text', r(0.594, 0.914, 0.372, 0.027), { hint: 'a signature' }),
  ],
  tables: [
    {
      id: 'trips',
      label: 'Trip detail',
      orientation: 'rows',
      rect: r(0.023, 0.267, 0.901, 0.433),
      key: 'tripDetail',
      maxRows: 16,
      columns: [
        col('date', 'Date', 'date', 0.023, 0.072),
        col('tripDetail', 'Trip Detail', 'text', 0.095, 0.31, { hint: 'A: origin, B: highway to a jurisdiction line, or C: destination, like "A: Fargo, ND"' }),
        col('jurisdiction', 'Jurisdiction (State/Province)', 'text', 0.405, 0.05, { hint: 'a two-letter state or province code, like ND' }),
        col('odometer', 'Odometer Readings', 'integer', 0.455, 0.14, { unit: 'mi' }),
        col('miles', 'Miles by Jurisdiction', 'integer', 0.595, 0.067, { unit: 'mi', min: 0, max: 1500 }),
        col('fuelStop', 'Fuel Stops (City, State, Vendor)', 'text', 0.662, 0.193),
        col('fuelVolume', 'Fuel Volume Purchased', 'number', 0.855, 0.069, { unit: 'gal', min: 0, max: 400 }),
      ],
    },
    perJurisdiction(1, 0.023),
    perJurisdiction(2, 0.214),
    perJurisdiction(3, 0.405),
    perJurisdiction(4, 0.596),
    perJurisdiction(5, 0.787),
  ],
  checks: [
    check('odometerMiles', 'Total odometer miles = ending − beginning reading', 'totalOdometerMiles == endOdometer - beginOdometer', { tolerance: 0 }),
    check('tripMiles', 'Total odometer miles must equal total trip miles', 'totalTripMiles == totalOdometerMiles', { tolerance: 0 }),
  ],
};
