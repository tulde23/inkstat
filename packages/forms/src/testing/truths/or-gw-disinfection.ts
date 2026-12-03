import type { Truth } from '../oracle';

/**
 * A made-up filled-in Monthly Disinfection Report for Ground Water Systems
 * (Oregon Health Authority): a small system with two wells, November 2026, one
 * reading every day.
 *
 * Planted problem: on day 17 the lowest residual is 0.12 mg/L, under the required
 * minimum of 0.2 (check residualMin, row 17). The operator answers Yes below, with
 * 3 hours until it was restored, so the 4-hour rule passes.
 */
const times = ['8:10', '8:05', '8:20', '7:55', '8:15', '9:30', '9:40', '8:10', '8:00', '8:25', '8:05', '8:15', '9:35', '9:45', '8:10', '8:00', '8:20', '8:15', '8:05', '9:30', '9:50', '8:10', '8:20', '8:00', '8:15', '10:05', '9:40', '9:35', '8:10', '8:05'];
const residuals = ['0.42', '0.38', '0.45', '0.40', '0.36', '0.41', '0.44', '0.39', '0.37', '0.43', '0.35', '0.40', '0.46', '0.42', '0.38', '0.31', '0.12', '0.34', '0.39', '0.41', '0.44', '0.40', '0.37', '0.42', '0.36', '0.45', '0.43', '0.39', '0.41', '0.38'];
const notes: Record<number, string> = {
  12: 'Refilled hypo tank',
  17: 'Low - pump airlock, fixed 11:20',
  26: 'Thanksgiving',
};

export const TRUTH: Truth = {
  planted: ['residualMin#17'],
  fields: {
    systemName: 'Cedar Hollow Water Co-op',
    pwsId: '00917',
    monthYear: '11 / 26',
    entryPoint: 'EP-A',
    requiredMin: '0.2',
    everBelow: 'Yes',
    longestHours: '3',
    monitoredEvery4h: 'Yes',
    printedName: 'D. K. Larsen',
    title: 'Operator',
    operatorCert: 'S-04412',
    phone: '541  555-0148',
    date: '12/02/26',
  },
  tables: {
    daily: times.map((time, i) => ({
      day: String(i + 1),
      time,
      sources: i >= 13 && i <= 15 ? 'Wells 1 & 2' : 'Well 1',
      residual: residuals[i],
      ...(notes[i + 1] ? { notes: notes[i + 1] } : {}),
    })),
  },
};
