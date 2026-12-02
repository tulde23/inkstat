import type { SQLiteDatabase } from 'expo-sqlite';

import type { WorkProfile } from '@inkstat/forms';

import { getSetting, setSetting } from '@/db';

/** What onboarding asked, kept on this phone only. */
const KEY = 'work_profile';

export const EMPTY_PROFILE: WorkProfile = { industries: [], goal: null, state: null, forms: [] };

/** The saved answers, or null when onboarding hasn't been done (or was skipped: then it's saved empty). */
export async function loadProfile(db: SQLiteDatabase): Promise<WorkProfile | null> {
  const raw = await getSetting(db, KEY);
  if (!raw) return null;
  try {
    return { ...EMPTY_PROFILE, ...(JSON.parse(raw) as Partial<WorkProfile>) };
  } catch {
    return null;
  }
}

export const saveProfile = (db: SQLiteDatabase, p: WorkProfile) => setSetting(db, KEY, JSON.stringify(p));

/** US states and DC, for "my state uses a different version". */
export const STATES: [string, string][] = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'], ['CO', 'Colorado'],
  ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'],
  ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'],
  ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'],
  ['MI', 'Michigan'], ['MN', 'Minnesota'], ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'],
  ['NE', 'Nebraska'], ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'],
  ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'],
  ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
  ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'],
  ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
];

export const stateName = (code: string | null) => (code ? (STATES.find(([c]) => c === code)?.[1] ?? code) : null);
