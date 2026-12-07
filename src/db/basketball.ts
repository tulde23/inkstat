import type { SQLiteDatabase } from 'expo-sqlite';

import { migrateTemplate, type Game, type MyTeam, type ScorebookTemplate } from '@inkstat/basketball';

import { clearSetting, getSetting, setSetting } from './index';

/**
 * Scorekeeping, on the phone: every game read from a scorebook, the teams you
 * keep the book for, and the scorebooks you showed InkStat. Games have a table
 * of their own (see migrate in ./index); teams and scorebooks are small lists
 * kept in settings.
 */

// ── Games ──

export async function saveGame(db: SQLiteDatabase, game: Game): Promise<void> {
  await db.runAsync(
    `INSERT INTO games (id, season, date, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET season = excluded.season, date = excluded.date,
       data = excluded.data, updated_at = excluded.updated_at`,
    game.id,
    game.season,
    game.date,
    JSON.stringify(game),
    game.createdAt,
    game.updatedAt,
  );
}

export async function getGame(db: SQLiteDatabase, id: string): Promise<Game | null> {
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM games WHERE id = ?', id);
  return row ? (JSON.parse(row.data) as Game) : null;
}

export async function listGames(db: SQLiteDatabase, season?: string): Promise<Game[]> {
  const rows = season
    ? await db.getAllAsync<{ data: string }>('SELECT data FROM games WHERE season = ? ORDER BY date DESC, created_at DESC', season)
    : await db.getAllAsync<{ data: string }>('SELECT data FROM games ORDER BY date DESC, created_at DESC');
  return rows.map((r) => JSON.parse(r.data) as Game);
}

export async function listSeasons(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ season: string }>('SELECT DISTINCT season FROM games ORDER BY season DESC');
  return rows.map((r) => r.season);
}

export async function deleteGame(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM games WHERE id = ?', id);
}

// ── Scorebooks shown to InkStat ──

const SCOREBOOKS_KEY = 'templates.basketball';
const ACTIVE_SCOREBOOK_KEY = 'templates.basketball.active';

async function readScorebooks(db: SQLiteDatabase): Promise<ScorebookTemplate[]> {
  const raw = await getSetting(db, SCOREBOOKS_KEY);
  try {
    return raw ? (JSON.parse(raw) as unknown[]).map(migrateTemplate).filter((t): t is ScorebookTemplate => !!t) : [];
  } catch {
    return [];
  }
}

/** Scorebooks you showed InkStat, most recently changed first. */
export async function listScorebooks(db: SQLiteDatabase): Promise<ScorebookTemplate[]> {
  return (await readScorebooks(db)).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getScorebook(db: SQLiteDatabase, id: string): Promise<ScorebookTemplate | null> {
  return (await readScorebooks(db)).find((t) => t.id === id) ?? null;
}

export async function saveScorebook(db: SQLiteDatabase, template: ScorebookTemplate): Promise<void> {
  const list = await readScorebooks(db);
  await setSetting(db, SCOREBOOKS_KEY, JSON.stringify([...list.filter((t) => t.id !== template.id), template]));
}

export async function deleteScorebook(db: SQLiteDatabase, id: string): Promise<void> {
  const list = await readScorebooks(db);
  await setSetting(db, SCOREBOOKS_KEY, JSON.stringify(list.filter((t) => t.id !== id)));
  if ((await getSetting(db, ACTIVE_SCOREBOOK_KEY)) === id) await clearSetting(db, ACTIVE_SCOREBOOK_KEY);
}

/** The scorebook last shown or chosen; null when there is none. */
export async function getActiveScorebook(db: SQLiteDatabase): Promise<ScorebookTemplate | null> {
  const list = await readScorebooks(db);
  const id = await getSetting(db, ACTIVE_SCOREBOOK_KEY);
  return list.find((t) => t.id === id) ?? null;
}

export async function setActiveScorebook(db: SQLiteDatabase, id: string | null): Promise<void> {
  if (id) await setSetting(db, ACTIVE_SCOREBOOK_KEY, id);
  else await clearSetting(db, ACTIVE_SCOREBOOK_KEY);
}

// ── Teams ──

const TEAMS_KEY = 'teams.basketball';
const CURRENT_TEAM_KEY = 'teams.basketball.current';

/** Your teams, oldest first. Kept on this phone. */
export async function listTeams(db: SQLiteDatabase): Promise<MyTeam[]> {
  try {
    const raw = await getSetting(db, TEAMS_KEY);
    return raw ? (JSON.parse(raw) as MyTeam[]) : [];
  } catch {
    return [];
  }
}

export async function saveTeam(db: SQLiteDatabase, team: MyTeam): Promise<void> {
  const list = await listTeams(db);
  const at = list.findIndex((t) => t.id === team.id);
  if (at >= 0) list[at] = team;
  else list.push(team);
  await setSetting(db, TEAMS_KEY, JSON.stringify(list));
}

/** The team on the home screen: the chosen one, else the first. */
export async function currentTeam(db: SQLiteDatabase): Promise<MyTeam | null> {
  const list = await listTeams(db);
  const id = await getSetting(db, CURRENT_TEAM_KEY);
  return list.find((t) => t.id === id) ?? list[0] ?? null;
}

export async function setCurrentTeam(db: SQLiteDatabase, id: string): Promise<void> {
  await setSetting(db, CURRENT_TEAM_KEY, id);
}

/** Removes a team and deletes its games. Returns the deleted games' ids, for their photos. */
export async function deleteTeam(db: SQLiteDatabase, id: string): Promise<string[]> {
  const games = (await listGames(db)).filter((g) => g.teamId === id);
  for (const g of games) await deleteGame(db, g.id);
  await setSetting(db, TEAMS_KEY, JSON.stringify((await listTeams(db)).filter((t) => t.id !== id)));
  if ((await getSetting(db, CURRENT_TEAM_KEY)) === id) await clearSetting(db, CURRENT_TEAM_KEY);
  return games.map((g) => g.id);
}
