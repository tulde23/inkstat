import type { FormTemplate } from '../types';
import anchors from './or-gw-disinfection.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Monthly Disinfection Report for Ground Water Systems (Oregon Health Authority) ──
// One printed line per day of the month (1–31). The day number is printed, so it
// keys the rows. The residual must not drop below the required minimum written at
// the top; if it does, the form asks how long until it was restored (over 4 hours,
// the Drinking Water Program must be told by the end of the next business day).

const yesNo = { options: ['Yes', 'No'] };

export const OR_GW_DISINFECTION: FormTemplate = {
  ...base,
  id: 'or-gw-disinfection',
  builtinId: 'or-gw-disinfection',
  name: 'Monthly Disinfection Report for Ground Water Systems (Oregon Health Authority)',
  description:
    'Oregon ground water system monthly report: the lowest free chlorine residual at the entry point each day (time, sources in use, notes), checked against the required minimum, plus the follow-up questions and operator details.',
  source: 'https://www.oregon.gov/oha/PH/HealthyEnvironments/DrinkingWater/Rules/GWR/Documents/GWDisinfectReport.pdf',
  anchors,
  fields: [
    box('systemName', 'System Name', 'text', r(0.19, 0.063, 0.41, 0.025)),
    box('pwsId', 'PWS ID# 41', 'text', r(0.715, 0.063, 0.195, 0.025), { hint: 'the digits written after the printed 41' }),
    box('monthYear', 'Month/Year', 'text', r(0.17, 0.088, 0.12, 0.025), { hint: 'month / year, like 11 / 26' }),
    box('entryPoint', 'Entry Point', 'text', r(0.378, 0.088, 0.225, 0.025)),
    box('requiredMin', 'Required Minimum Residual', 'number', r(0.795, 0.088, 0.058, 0.025), { unit: 'mg/L', min: 0, max: 4 }),
    box('everBelow', 'Was the chlorine residual ever less than the required minimum residual?', 'choice', r(0.622, 0.692, 0.098, 0.018), yesNo),
    box('longestHours', 'If yes, longest time period until the required level was restored', 'number', r(0.553, 0.709, 0.045, 0.017), { unit: 'hours', min: 0 }),
    box('monitoredEvery4h', 'GWS serving 3,300 or fewer: did you monitor every four hours until the residual returned?', 'choice', r(0.19, 0.793, 0.115, 0.018), yesNo),
    box('equipmentFailed', 'GWS serving more than 3,300: did continuous monitoring equipment fail this month?', 'choice', r(0.471, 0.778, 0.1, 0.018), yesNo),
    box('grabSamples', 'If yes, were grab samples collected every four hours?', 'choice', r(0.471, 0.829, 0.1, 0.018), yesNo),
    box('failedDate', 'Date continuous monitoring equipment failed', 'date', r(0.742, 0.797, 0.17, 0.019)),
    box('returnedDate', 'Date it was returned to service', 'date', r(0.742, 0.846, 0.17, 0.019)),
    box('printedName', 'Printed Name', 'text', r(0.175, 0.875, 0.25, 0.02)),
    box('title', 'Title', 'text', r(0.462, 0.875, 0.165, 0.02)),
    box('operatorCert', 'Operator Certification #', 'text', r(0.828, 0.875, 0.088, 0.02)),
    box('phone', 'Phone #', 'text', r(0.495, 0.899, 0.135, 0.02)),
    box('date', 'Date', 'date', r(0.12, 0.92, 0.2, 0.02)),
    box('smallSystem', 'Small Groundwater System', 'checkbox', r(0.848, 0.922, 0.021, 0.017)),
  ],
  tables: [
    {
      id: 'daily',
      label: 'Daily residual',
      orientation: 'rows',
      rect: r(0.08, 0.162, 0.836, 0.527),
      key: 'day',
      maxRows: 31,
      columns: [
        col('day', 'Date', 'integer', 0.08, 0.057, { min: 1, max: 31, hint: 'the printed day of the month' }),
        col('time', 'Time', 'time', 0.137, 0.076),
        col('sources', 'Source(s) in use', 'text', 0.213, 0.242),
        col('residual', 'Lowest free chlorine residual at entry point to distribution system', 'number', 0.455, 0.191, { unit: 'mg/L', min: 0, max: 4 }),
        col('notes', 'Notes', 'text', 0.646, 0.27),
      ],
    },
  ],
  checks: [
    check('residualMin', 'Residual at or above the Required Minimum Residual', 'residual >= requiredMin', { table: 'daily' }),
    check('restored4h', 'Restored within 4 hours (else notify the Drinking Water Program by end of next business day)', 'longestHours <= 4'),
  ],
};
