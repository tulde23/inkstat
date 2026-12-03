/**
 * A built-in template, or its made-up truth, as JSON for the Python tools in this folder:
 *
 *   npx tsx scripts/forms/dump-template.ts <template id> > template.json
 *   npx tsx scripts/forms/dump-template.ts <template id> truth > truth.json
 *
 * Includes templates still being built (not yet in LIBRARY).
 */
import { BUILDING, LIBRARY } from '../../packages/forms/src/library/index';
import { TRUTHS } from '../../packages/forms/src/testing/truths';

const [id, what] = process.argv.slice(2);
const all = [...LIBRARY, ...BUILDING];
const t = all.find((x) => x.id === id);
if (!t) {
  process.stderr.write(`No template "${id}". Known: ${all.map((x) => x.id).join(', ')}\n`);
  process.exit(1);
}
process.stdout.write(JSON.stringify(what === 'truth' ? TRUTHS[id] : t, null, 1) + '\n');
