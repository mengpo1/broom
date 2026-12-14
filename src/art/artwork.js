// Hand-drawn artwork: images that replace, one by one, the drawings the game paints by code.
//
// The build (work/scripts/build.mjs) embeds every PNG, JPEG or WebP found under the `dessins/` folder of the repository
// into index.html, as `globalThis.__VIRAGE_ARTWORK__ = { 'folder/sub/name.png': 'data:image/png;base64,...' }`.
// Nothing is embedded when the folder holds no image, and the game then draws exactly as before.
//
// An image is recognised by its file name, the same names as the exported elements (elements-graphiques/brut/):
//   <sprite id>.png                   replaces that drawing (cockpit.near.0, cockpit.glove.0, fx.puff.1, tree.pine.0...)
//                                     the image is fitted to the drawing's frame: draw it with the same proportions
//   angle-NN-couleurs-fixes.png       the car seen from angle NN (00 rear ... 24 front), fixed colours
//   angle-NN-masque-livree.png        its livery mask (red, green, blue channels receive the team's three colours)
//   panorama-plan-N.png               the horizon panorama N (0 far ... 2 near), in a folder named after the theme
//   cockpit.full.P.png (+ .json)      a whole cockpit illustration for player P (both sides, steering wheel and hands
//                                     painted in it), drawn instead of every cockpit drawing; its .json file places the
//                                     rear views and the rev needle on it (see cockpit-layer.js)
// Folders only sort the images, except a folder named after a circuit theme (alpine, coast...): an image inside it is
// used on that theme only, and wins over an image of the same name outside any theme folder (used on every theme).

/** Largest resolution kept for an atlas drawing, as a multiple of the size the game draws it at. */
export const ARTWORK_MAX_SCALE = 2;

const NAME = /^(.*)\.(png|jpe?g|webp|json)$/i;
const CAR_LAYER = /^angle-(\d+)-(couleurs-fixes|masque-livree)$/;
const BACKDROP_LAYER = /^panorama-plan-(\d+)$/;

/** The images embedded by the build, or null when there are none (the default game). */
export function embeddedArtwork() {
  const files = globalThis.__VIRAGE_ARTWORK__;
  return files && Object.keys(files).length ? files : null;
}

/** Parse a path of the dessins/ folder: { folders, name } (name without extension), or null if not an image. */
export function parseArtworkPath(path) {
  const parts = path.split('/').filter(Boolean);
  const match = NAME.exec(parts.pop() || '');
  return match ? { folders: parts, name: match[1] } : null;
}

/** Decoded artwork, looked up by drawing id and theme. */
export class Artwork {
  /** @param entries [{ folders, name, image }] (image: ImageBitmap or anything drawImage accepts, with width/height) */
  constructor(entries, themeIds) {
    this.themes = new Set(themeIds);
    this.byName = new Map();
    for (const e of entries) {
      const theme = e.folders.find((f) => this.themes.has(f)) || null;
      if (!this.byName.has(e.name)) this.byName.set(e.name, new Map());
      this.byName.get(e.name).set(theme, e.image);    // a later file of the same name and theme wins
    }
    this.used = new Set();
  }

  /** Decode the embedded images (asynchronous). Undecodable files are reported and skipped. */
  static async load(files, themeIds) {
    const entries = [], settings = new Map();
    for (const [path, url] of Object.entries(files)) {
      const parsed = parseArtworkPath(path);
      if (!parsed) continue;
      try {
        if (/\.json$/i.test(path)) { settings.set(parsed.name, await (await fetch(url)).json()); continue; }
        const blob = await (await fetch(url)).blob();
        entries.push({ ...parsed, image: await createImageBitmap(blob) });
      } catch (error) {
        console.warn(`[dessins] ${path} : image illisible (${error.message})`);
      }
    }
    const artwork = new Artwork(entries, themeIds);
    artwork.settings = settings;
    return artwork;
  }

  /** The settings (.json file) given with image `name`, or null. */
  setting(name) { return (this.settings && this.settings.get(name)) || null; }

  get size() { return this.byName.size; }

  /** The image replacing `name` on `theme` (null: every theme), or null. */
  find(name, theme = null) {
    const forName = this.byName.get(name);
    if (!forName) return null;
    const image = (theme && forName.get(theme)) || forName.get(null) || null;
    if (image) this.used.add(name);
    return image;
  }

  /** Car layer `angle` (0..24): { fixed, mask }, each an image or null. */
  car(angle) {
    const nn = String(angle).padStart(2, '0');
    return { fixed: this.find(`angle-${nn}-couleurs-fixes`), mask: this.find(`angle-${nn}-masque-livree`) };
  }

  backdrop(layer, theme) { return this.find(`panorama-plan-${layer}`, theme); }

  /** Names of the images that matched nothing the game draws (spelling mistakes...). */
  unused() {
    return [...this.byName.keys()].filter((name) => !this.used.has(name) && !CAR_LAYER.test(name) && !BACKDROP_LAYER.test(name));
  }
}

/**
 * Wrap a drawing: the image fitted to the frame instead of the painting. `scale` is the resolution kept in the atlas,
 * relative to the drawing's size (1 to ARTWORK_MAX_SCALE): the image's own resolution, capped.
 */
export function artworkScale(image, width, height, maxEdge) {
  const s = Math.min(image.width / width, image.height / height, ARTWORK_MAX_SCALE, maxEdge / width, maxEdge / height);
  return Math.max(1, s);
}

export function paintImage(image) {
  return (ctx, w, h) => {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, w, h);
  };
}
