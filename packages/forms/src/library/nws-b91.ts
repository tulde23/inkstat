import type { FormTemplate } from '../types';
import anchors from './nws-b91.anchors.json';
import { base, box, check, col, r } from './shared';

// ── Record of River and Climatological Observations (NWS B-91) ──
// Page 1 only: the station header and the 31-day observation grid. The 31 rows
// are evenly spaced (rows 12 and 22 carry the hour numbers in the hourly
// precipitation area only), so the grid is one table, keyed by the printed date.
// Left out: the 24 hourly Y/P precipitation ticks, the weather day counts
// printed under the grid, the hour in "GAGE READING AT __A.M.", and page 2.
// Precipitation, snowfall and snow depth are numbers, or "T" for a trace.

const temp = { unit: '°F', min: -60, max: 130 };
const tick = (id: string, label: string, x: number, w: number) =>
  col(id, label, 'checkbox', x, w, {
    hint: 'ticked when it happened that day',
  });

export const NWS_B91: FormTemplate = {
  ...base,
  id: 'nws-b91',
  builtinId: 'nws-b91',
  name: 'Record of River and Climatological Observations (NWS B-91)',
  description:
    'NWS cooperative observer monthly sheet: one row per day with max, min and at-observation temperature, 24-hour precipitation, snowfall, snow depth, weather ticks and river stage, plus the month totals.',
  source: 'https://www.weather.gov/media/coop/WS%20Form%20B-91%20%20(Rev(1).%2010-2024).pdf',
  anchors,
  fields: [
    box('station', 'STATION (Climatological)', 'text', r(0.031, 0.051, 0.128, 0.014)),
    box('riverStation', 'River Station, if different', 'text', r(0.161, 0.051, 0.181, 0.014)),
    box('month', 'MONTH', 'text', r(0.345, 0.05, 0.076, 0.015)),
    box('year', 'Year (20__)', 'integer', r(0.47, 0.036, 0.046, 0.028), {
      min: 0,
      max: 99,
      hint: 'the two digits after the printed 20',
    }),
    box('state', 'STATE', 'text', r(0.06, 0.066, 0.098, 0.019)),
    box('county', 'COUNTY', 'text', r(0.2, 0.066, 0.142, 0.019)),
    box('river', 'RIVER', 'text', r(0.373, 0.066, 0.143, 0.019)),
    box('obsTimeRiver', 'TIME (local) OF OBSERVATION: RIVER', 'time', r(0.057, 0.099, 0.101, 0.015)),
    box('obsTimeTemp', 'TIME (local) OF OBSERVATION: TEMP.', 'time', r(0.19, 0.087, 0.066, 0.027)),
    box('obsTimePrecip', 'TIME (local) OF OBSERVATION: PRECIPITATION', 'time', r(0.258, 0.101, 0.084, 0.014)),
    box('standardTime', 'STANDARD TIME IN USE', 'text', r(0.438, 0.087, 0.078, 0.027), { hint: 'a time zone like CST' }),
    box('gageType', 'TYPE OF RIVER GAGE', 'text', r(0.031, 0.13, 0.127, 0.025)),
    box('gageZero', 'ELEVATION OF RIVER GAGE ZERO', 'number', r(0.212, 0.13, 0.034, 0.025), { unit: 'ft' }),
    box('floodStage', 'FLOOD STAGE', 'number', r(0.275, 0.143, 0.045, 0.013), {
      unit: 'ft',
      min: 0,
      max: 100,
    }),
    box('normalPool', 'NORMAL POOL STAGE', 'number', r(0.345, 0.131, 0.157, 0.024), { unit: 'ft' }),
    box('sumMax', 'sum: MAX.', 'number', r(0.052, 0.905, 0.033, 0.024), {
      unit: '°F',
    }),
    box('sumMin', 'sum: MIN.', 'number', r(0.087, 0.905, 0.032, 0.024), {
      unit: '°F',
    }),
    box('sumPrecip', 'sum: 24-HR AMOUNTS, Rain, melted snow', 'number', r(0.16, 0.905, 0.039, 0.024), { unit: 'in', min: 0 }),
    box('sumSnowfall', 'sum: Snow, ice pellets', 'number', r(0.2, 0.905, 0.033, 0.024), { unit: 'in', min: 0 }),
    box('checkBarReading', 'CHECK BAR: READING', 'number', r(0.316, 0.931, 0.068, 0.026), { unit: 'ft' }),
    box('checkBarDate', 'CHECK BAR: DATE', 'date', r(0.411, 0.931, 0.105, 0.026)),
  ],
  tables: [
    {
      id: 'days',
      label: 'Daily observations',
      orientation: 'rows',
      rect: r(0.03, 0.34, 0.928, 0.564),
      key: 'date',
      maxRows: 31,
      columns: [
        col('date', 'DATE', 'integer', 0.03, 0.021, {
          min: 1,
          max: 31,
          hint: 'the printed day of the month',
        }),
        col('maxTemp', 'TEMPERATURE F.: MAX.', 'number', 0.052, 0.033, temp),
        col('minTemp', 'TEMPERATURE F.: MIN.', 'number', 0.087, 0.032, temp),
        col('atObs', 'TEMPERATURE F.: AT OBSN.', 'number', 0.121, 0.038, temp),
        col('precip', 'PRECIPITATION 24-HR AMOUNTS: Rain, melted snow, etc. (Ins. and hundredths)', 'number', 0.16, 0.039, {
          unit: 'in',
          codes: ['T'],
          hint: 'inches and hundredths, like 0.25, or T for a trace; a written 0 means none and is copied as 0',
        }),
        col('snowfall', 'PRECIPITATION 24-HR AMOUNTS: Snow, ice pellets (Ins. and tenths)', 'number', 0.2, 0.033, {
          unit: 'in',
          codes: ['T'],
          hint: 'inches and tenths, or T for a trace; a written 0 means none and is copied as 0',
        }),
        col('snowDepth', 'At ob.: Snow, ice pellets, hail, ice on ground (Ins.)', 'number', 0.234, 0.039, {
          unit: 'in',
          codes: ['T'],
          hint: 'whole inches, or T for a trace; a written 0 means none and is copied as 0',
        }),
        tick('fog', 'WEATHER: Fog', 0.519, 0.018),
        tick('icePellets', 'WEATHER: Ice pellets', 0.539, 0.018),
        tick('glaze', 'WEATHER: Glaze', 0.559, 0.018),
        tick('thunder', 'WEATHER: Thunder', 0.578, 0.02),
        tick('hail', 'WEATHER: Hail', 0.599, 0.016),
        tick('damagingWinds', 'WEATHER: Damaging Winds', 0.616, 0.027),
        col('obsTime', 'Time of observation if different from above', 'time', 0.644, 0.028),
        col('condition', 'RIVER STAGE: CONDITION', 'text', 0.673, 0.016, {
          hint: 'a river condition code letter',
        }),
        col('gageReading', 'RIVER STAGE: GAGE READING', 'number', 0.69, 0.056, {
          unit: 'ft',
          min: -20,
          max: 100,
        }),
        col('tendency', 'RIVER STAGE: TENDENCY', 'text', 0.747, 0.016, {
          hint: 'R rising, F falling, S steady',
        }),
        col('remarks', 'REMARKS (Special observations, etc.)', 'text', 0.764, 0.128),
      ],
    },
  ],
  checks: [
    check('maxGeMin', 'MAX. at least MIN.', 'maxTemp >= minTemp', {
      table: 'days',
    }),
    check('atObsInRange', 'AT OBSN. between MIN. and MAX.', 'atObs >= minTemp and atObs <= maxTemp', { table: 'days' }),
    check('sumMaxGeMin', 'sum of MAX. at least sum of MIN.', 'sumMax >= sumMin'),
  ],
};
