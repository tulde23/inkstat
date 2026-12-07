import type { Truth } from '../oracle';

/**
 * Made-up filled-in pages of the built-in basketball scorebooks: one team's
 * page each. Teams, coaches and players are invented. Fouls stay within five,
 * so nothing is planted; player points add up to the final in the score by quarters.
 */
const PLAYERS = [
  { player: '3 J. Alvarez', fouls: '2', points: '11' },
  { player: '5 M. Okoro', fouls: '1', points: '6' },
  { player: '10 T. Lindqvist', fouls: '0', points: '4' },
  { player: '12 R. Haddad', fouls: '3', points: '9' },
  { player: '14 D. Pruitt', fouls: '5', points: '2' },
  { player: '21 K. Nakamura', fouls: '1', points: '8' },
  { player: '23 B. Osei', fouls: '4', points: '0' },
  { player: '30 L. Ferreira', fouls: '2', points: '4' },
];

const page = (fields: Record<string, string>): Truth => ({ planted: [], fields, tables: { players: PLAYERS } });

export const NFHS_CHAMPION = page({ team: 'Harbor Falcons', coach: 'G. Whitley', date: '1/16/26', scoreByPeriod: '10 12 9 13 44' });
export const SCORERIGHT = page({ team: 'Pine Ridge', coach: 'S. Adeyemi', location: 'Pine Ridge MS' });
export const GLOVER_SHORT = page({ team: 'Lakeview Hawks', coach: 'P. Durand', date: '2/03/26', location: 'Lakeview gym', scoreByPeriod: '8 14 10 12 44' });
