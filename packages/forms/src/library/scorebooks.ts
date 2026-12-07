import { LIBRARY as BOOKS, type Band, type BuiltinLayout, type PartId } from '@inkstat/basketball';
import type { NormRect } from '@inkstat/ocr-engine';

import type { BoxField, FormTemplate, TableColumn } from '../types';
import { base, box, check, col } from './shared';

// ── Basketball scorebooks ──
// The built-in books from @inkstat/basketball (NFHS Champion, Score-Right,
// Glover's Short Form), as form templates: the game details as single fields
// and the player table as a row table keyed by the player's name. Their
// printed-label anchors and boxes are the basketball package's own, so a book
// is measured in one place. Team fouls and timeouts (grids of crossed-off marks)
// are left out, as is the score-by-period breakdown into separate periods: the
// whole row is read as written.

const rectOf = (layout: BuiltinLayout, id: PartId) => layout.parts[id] as NormRect | undefined;
const bandOf = (layout: BuiltinLayout, id: PartId) => layout.parts[id] as Band | undefined;

const DETAILS: { part: PartId; id: string; label: string; kind: BoxField['kind']; hint?: string }[] = [
  { part: 'teamName', id: 'team', label: 'Team', kind: 'text', hint: 'the handwritten team name' },
  { part: 'coach', id: 'coach', label: 'Coach', kind: 'text' },
  { part: 'date', id: 'date', label: 'Date', kind: 'date' },
  { part: 'location', id: 'location', label: 'Played at', kind: 'text', hint: 'where the game was played' },
  { part: 'quarters', id: 'scoreByPeriod', label: 'Score by quarters', kind: 'text', hint: 'each period’s score in order, then the final, separated by spaces' },
];

function scorebook(layout: BuiltinLayout, source?: string): FormTemplate {
  const enabled = new Set(layout.enabled);
  const fields = DETAILS.filter((d) => enabled.has(d.part) && rectOf(layout, d.part)).map((d) =>
    box(d.id, d.label, d.kind, rectOf(layout, d.part)!, d.hint ? { hint: d.hint } : {}),
  );

  const columns: TableColumn[] = [];
  const names = bandOf(layout, 'names');
  const fouls = bandOf(layout, 'fouls');
  const points = bandOf(layout, 'points');
  if (names) columns.push(col('player', 'Player', 'text', names.x, names.w, { hint: 'the player’s name, with the jersey number if it is written beside it' }));
  if (fouls) columns.push(col('fouls', 'Fouls (P1–P5)', 'integer', fouls.x, fouls.w, { min: 0, max: 5, hint: 'how many of the five foul boxes are marked; 0 when none are' }));
  if (points) columns.push(col('points', 'Total points', 'integer', points.x, points.w, { min: 0, max: 99 }));

  const rows = rectOf(layout, 'rows')!;
  return {
    ...base,
    id: `bb-${layout.id}`,
    builtinId: `bb-${layout.id}`,
    name: layout.name,
    description: layout.description,
    source,
    anchors: layout.anchors,
    fields,
    tables: [{ id: 'players', label: 'Players', orientation: 'rows', rect: rows, key: 'player', maxRows: 15, columns }],
    checks: [check('fouledOut', 'No more than 5 fouls', 'fouls <= 5', { table: 'players' })],
  };
}

const book = (id: string) => {
  const layout = BOOKS.find((b) => b.id === id);
  if (!layout) throw new Error(`No built-in scorebook "${id}"`);
  return layout;
};

export const BB_NFHS_CHAMPION = scorebook(book('nfhs-champion'), 'https://www.championsports.com/nfhs-approved-basketball-scorebook');
export const BB_SCORERIGHT = scorebook(book('nfhs-scoreright'));
export const BB_GLOVER_SHORT = scorebook(book('glover-short-form'), 'https://gloversscorebooks.com/');

export const SCOREBOOKS: FormTemplate[] = [BB_NFHS_CHAMPION, BB_SCORERIGHT, BB_GLOVER_SHORT];
