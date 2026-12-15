// Hand-drawn artwork (dessins/): naming rules, theme folders, resolution kept, and a build without images unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Artwork, parseArtworkPath, artworkScale, ARTWORK_MAX_SCALE } from '../../src/art/artwork.js';
import { THEME_IDS } from '../../src/art/palettes/palettes.js';
import { artworkScript } from '../../work/scripts/build.mjs';

const entry = (path, image) => ({ ...parseArtworkPath(path), image });

test('an image is named after the drawing it replaces; folders only sort, except theme folders', () => {
  assert.deepEqual(parseArtworkPath('cockpit/cockpit.near.0.png'), { folders: ['cockpit'], name: 'cockpit.near.0' });
  assert.deepEqual(parseArtworkPath('tree.pine.0.PNG'), { folders: [], name: 'tree.pine.0' });
  assert.equal(parseArtworkPath('notes.txt'), null);
  const art = new Artwork([
    entry('cockpit/cockpit.near.0.png', 'near'),
    entry('decors/tree.pine.0.png', 'every-theme'),
    entry('decors/alpine/tree.pine.0.png', 'alpine-only'),
    entry('decors/coast/bush.0.png', 'coast-bush'),
    entry('voitures/angle-03-couleurs-fixes.png', 'car3'),
    entry('panoramas/desert/panorama-plan-1.png', 'desert-1'),
  ], THEME_IDS);
  assert.equal(art.find('cockpit.near.0'), 'near');
  assert.equal(art.find('cockpit.near.1'), null);
  assert.equal(art.find('tree.pine.0', 'alpine'), 'alpine-only');
  assert.equal(art.find('tree.pine.0', 'forest'), 'every-theme');
  assert.equal(art.find('bush.0', 'coast'), 'coast-bush');
  assert.equal(art.find('bush.0', 'alpine'), null, 'a theme image stays on its theme');
  assert.deepEqual(art.car(3), { fixed: 'car3', mask: null });
  assert.equal(art.backdrop(1, 'desert'), 'desert-1');
  assert.equal(art.backdrop(1, 'canyon'), null);
});

test('names matching nothing are reported', () => {
  const art = new Artwork([entry('fx.puff.0.png', 1), entry('fx.pufff.0.png', 2), entry('angle-00-masque-livree.png', 3)], THEME_IDS);
  art.find('fx.puff.0');
  assert.deepEqual(art.unused(), ['fx.pufff.0']);
});

test('the resolution kept follows the image, between the game size and the cap', () => {
  assert.equal(artworkScale({ width: 100, height: 50 }, 200, 100, 2036), 1, 'a smaller image is stretched, never shrunk below the game size');
  assert.equal(artworkScale({ width: 300, height: 150 }, 200, 100, 2036), 1.5);
  assert.equal(artworkScale({ width: 2000, height: 1000 }, 200, 100, 2036), ARTWORK_MAX_SCALE);
  assert.equal(artworkScale({ width: 2576, height: 898 }, 1288, 449, 2036), 2036 / 1288, 'capped by the atlas layer');
});

test('the build embeds the images of the folder, and nothing without them', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dessins-'));
  try {
    assert.equal(artworkScript(join(dir, 'missing')).script, '');
    writeFileSync(join(dir, 'LISEZMOI.md'), 'notes');
    assert.equal(artworkScript(dir).script, '', 'only images count');
    mkdirSync(join(dir, 'cockpit'));
    writeFileSync(join(dir, 'cockpit', 'cockpit.dial.png'), Buffer.from([137, 80, 78, 71]));
    const { script, names } = artworkScript(dir);
    assert.deepEqual(names, ['cockpit/cockpit.dial.png']);
    assert.match(script, /^globalThis\.__VIRAGE_ARTWORK__ = \{"cockpit\/cockpit\.dial\.png":"data:image\/png;base64,iVBORw=="\};\n$/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
