/**
 * Scores reads of the built-in sample photos against their made-up truths, cell by cell.
 * Takes the reads as JSON lines of { template_id, data } (data: a saved read), the
 * newest per template:
 *
 *   npx tsx scripts/forms/score-reads.ts reads.jsonl [--misses]
 */
import { readFileSync } from 'node:fs';

import { LIBRARY } from '../../packages/forms/src/index';
import type { FormData } from '../../packages/forms/src/types';
import { accuracy, scoreRead } from '../../packages/forms/src/testing/score';
import { TRUTHS } from '../../packages/forms/src/testing/truths';

const [file, flag] = process.argv.slice(2);
const newest = new Map<string, { data: FormData; seconds: number; at: number }>();
for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
  const { template_id, data } = JSON.parse(line) as { template_id: string; data: string };
  const read = JSON.parse(data) as { data: FormData; seconds: number; createdAt: number };
  const was = newest.get(template_id);
  if (!was || read.createdAt > was.at) newest.set(template_id, { data: read.data, seconds: read.seconds, at: read.createdAt });
}

let total = { right: 0, cells: 0 };
for (const t of LIBRARY) {
  const read = newest.get(t.id);
  const truth = TRUTHS[t.id];
  if (!read || !truth) continue;
  const s = scoreRead(t, truth, read.data);
  const cells = s.right + s.wrong + s.missed + s.extra;
  total = { right: total.right + s.right, cells: total.cells + cells };
  console.log(
    `${t.id.padEnd(20)} ${(accuracy(s) * 100).toFixed(1).padStart(5)}%  right ${s.right}/${cells}  wrong ${s.wrong}  missed ${s.missed}  extra ${s.extra}  ${read.seconds}s`,
  );
  if (flag === '--misses') for (const m of s.misses) console.log(`    ${m.where}: ${JSON.stringify(m.truth)} → ${JSON.stringify(m.read)}`);
}
console.log(`${'all'.padEnd(20)} ${((total.right / Math.max(1, total.cells)) * 100).toFixed(1).padStart(5)}%  right ${total.right}/${total.cells}`);
