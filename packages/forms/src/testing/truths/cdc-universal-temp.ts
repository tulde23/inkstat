import type { Truth } from '../oracle';

/**
 * A made-up filled-in Universal Temperature Log (CDC): a pharmacy refrigerator in
 * °F, logged every day from the 1st to the 7th. Min/max are read each morning
 * (Option 1); the current temperature morning and evening.
 *
 * Planted problem: on day 7 pm (line 14) the current temperature is 47.4°F, above
 * the refrigerator range of 36–46°F (check refrigeratorF_current, row 14). The
 * excursion is marked Yes.
 */
export const TRUTH: Truth = {
  planted: ['refrigeratorF_current#14'],
  fields: {
    monthYear: 'Nov 2026',
    fahrenheit: true,
    facility: 'Elm St Pharmacy / 40817',
    storageUnit: 'Main fridge, back room',
    refrigerator: true,
  },
  tables: {
    log: [
      { time: '8:02', initials: 'RK', current: '40.1', minimum: '38.6', maximum: '42.3', excursion: 'No' },
      { time: '4:31', initials: 'RK', current: '41.0', excursion: 'No' },
      { time: '8:10', initials: 'JT', current: '39.8', minimum: '38.2', maximum: '41.9', excursion: 'No' },
      { time: '4:45', initials: 'JT', current: '40.6', excursion: 'No' },
      { time: '7:58', initials: 'RK', current: '40.4', minimum: '38.9', maximum: '42.0', excursion: 'No' },
      { time: '4:20', initials: 'MO', current: '41.3', excursion: 'No' },
      { time: '8:05', initials: 'MO', current: '39.5', minimum: '37.8', maximum: '42.6', excursion: 'No' },
      { time: '4:38', initials: 'RK', current: '40.9', excursion: 'No' },
      { time: '8:14', initials: 'JT', current: '40.2', minimum: '38.4', maximum: '41.7', excursion: 'No' },
      { time: '4:52', initials: 'JT', current: '41.5', excursion: 'No' },
      { time: '7:49', initials: 'RK', current: '39.9', minimum: '38.1', maximum: '42.8', excursion: 'No' },
      { time: '4:27', initials: 'MO', current: '42.2', excursion: 'No' },
      { time: '8:07', initials: 'MO', current: '40.7', minimum: '38.5', maximum: '43.4', excursion: 'No' },
      { time: '4:40', initials: 'RK', current: '47.4', excursion: 'Yes' },
    ],
  },
};
