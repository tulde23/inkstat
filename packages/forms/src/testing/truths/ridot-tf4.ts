import type { Truth } from '../oracle';

/**
 * A made-up filled-in Nuclear Density Test of HMA (RIDOT TF4).
 * Planted problem: test 2 averages 137.7 lbf/ft³, 91.1% of the plant lab density,
 * below the 92% specification (meetsSpec#2), so the sheet is marked Does Not Meet Spec.
 */
export const TRUTH: Truth = {
  fields: {
    residentOffice: 'Lincoln',
    itemNo: '401.0110',
    date: '10/21/26',
    contractNo: '2026-CH-0522',
    ptsid: '45109',
    fapNo: 'NHPP-0146(012)',
    project: 'Route 146 Resurfacing',
    location: 'Lincoln',
    gaugeNo: '3440-31877',
    dailyStd: '2781 / 684',
    testType: 'Acceptance',
    pavementNotes: 'Surface course, 1.5 in lift',
    pavementType: '9.5 mm Surface',
    plantCounterNo: 'Plant 7 / 1184',
    A: '151.2',
    coreNumbers: 'C-14, C-15',
    lotNotes: 'Northbound travel lane',
    lotBegin: '40+00',
    lotEnd: '70+00',
    lotLength: '3000',
    minTests: '4',
    spec: 'Does Not Meet Spec',
    remarks: 'Test 2 low, area rerolled, retest 10/22',
    technician: 'J. Doe',
    technicianDate: '10/21/26',
    reviewedBy: 'K. Roe',
    reviewedDate: '10/23/26',
  },
  tables: {
    tests: [
      { B: '40+00', C: '750', D: '0.3816', E: '286.2', F: '42+86', G: '12', H: '0.5527', I: '6.63', J: '141.8', K: '142.6', L: '142.2', M: '94.0', specification: '92' },
      { B: '47+50', C: '750', D: '0.8142', E: '610.7', F: '53+61', G: '12', H: '0.2195', I: '2.63', J: '138.1', K: '137.3', L: '137.7', M: '91.1', specification: '92' },
      { B: '55+00', C: '750', D: '0.0973', E: '73.0', F: '55+73', G: '12', H: '0.7408', I: '8.89', J: '143.5', K: '144.1', L: '143.8', M: '95.1', specification: '92' },
      { B: '62+50', C: '750', D: '0.6651', E: '498.8', F: '67+49', G: '12', H: '0.4089', I: '4.91', J: '140.9', K: '141.5', L: '141.2', M: '93.4', specification: '92' },
    ],
  },
  planted: ['meetsSpec#2'],
};
