import type { Truth } from '../oracle';

/**
 * A made-up filled-in UST Walkthrough Inspection Checklist (SC DES D-3184),
 * January to September. The site has an ATG and mechanical line leak detectors,
 * so the SIR (9) and interstitial monitoring (10) rows are not used.
 *
 * Planted problem: in July (record 7) the ATG item (6) is not initialled, so
 * `atgChecked#7` fails: the monthly release detection check wasn't recorded.
 */
const DATES = ['1/14/26', '2/11/26', '3/12/26', '4/15/26', '5/13/26', '6/10/26', '7/15/26', '8/12/26', '9/16/26'];

const month = (date: string, atg = true) => ({
  dateSpill: date,
  spillVisual: true,
  spillLiquid: true,
  spillInterstitial: true,
  fillCap: true,
  fillPipe: true,
  dateDetect: date,
  atg,
  lldLights: true,
  lldConditions: true,
  alarms: true,
  records: true,
});

export const TRUTH: Truth = {
  planted: ['atgChecked#7'],
  fields: {
    permitId: '19-04417',
    facilityName: 'Pinewood Crossroads Fuel Stop',
    inspector: 'R. Calloway',
    year: '2026',
    address: '4120 Old Mill Rd, Ridgeview SC',
    phone: '(803) 555-0142',
  },
  tables: {
    monthly: DATES.map((d, i) => month(d, i !== 6)),
  },
};
