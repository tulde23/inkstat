/**
 * A built-in template's tick boxes (where InkStat measures ink instead of reading), as JSON:
 *
 *   npx tsx scripts/forms/tick-cells.ts <template id> > cells.json
 */
import { LIBRARY, tickCells } from '../../packages/forms/src/index';

const t = LIBRARY.find((x) => x.id === process.argv[2]);
if (!t) {
  process.stderr.write(`No template "${process.argv[2]}"\n`);
  process.exit(1);
}
process.stdout.write(JSON.stringify(tickCells(t)) + '\n');
