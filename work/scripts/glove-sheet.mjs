// Renders the sheet of the driver's gloves (work/dev/glove-sheet.js): before / after, the glove large on the rim
// and the wheel with both arms at three turns.  node work/scripts/glove-sheet.mjs [out.png]
import { resolve } from 'node:path';
import { openStandalone, root } from './lib-browser.mjs';

const out = process.argv[2] || 'work/renders/drift-arms/gants-avant-apres.png';
const entry = process.argv[3] || 'work/dev/glove-sheet.js';
const { page, logs, close } = await openStandalone({ entry, width: 2000, height: 1500, body: '<canvas id="c"></canvas>' });
try {
  await page.waitForFunction(() => window.gloveSheet, null, { timeout: 15000 });
  await page.evaluate(() => window.gloveSheet.draw());
  await page.locator('#c').screenshot({ path: resolve(root, out) });
  console.log(`-> ${out}`);
} finally {
  const errors = logs.filter((l) => l.includes('error'));
  if (errors.length) console.log(errors.join('\n'));
  await close();
}
