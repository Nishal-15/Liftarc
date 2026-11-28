/**
 * Image pipeline for Lift Arc Industries
 * --------------------------------------
 * Run with:  npm run images
 *
 * Source photos live in /images (NOT served to the public; they still contain
 * the phone's metadata strip, date and GPS coordinates).
 * This script writes web-ready copies to /public/images/work/:
 *   1. Detects and crops the white "POCO M7 · 26mm f/1.5 · ISO · GPS" strip at
 *      the bottom of each phone photo (and the "Galaxy M33" watermark on 3.jpeg).
 *   2. Applies ONE consistent tone treatment to every photo (normalise exposure,
 *      slightly lower saturation) so cards look like one set.
 *   3. Strips all EXIF metadata (sharp does this by default), including GPS.
 *   4. Exports WebP at 800px and 1400px wide, plus a manifest with the final
 *      dimensions so <img> tags get width/height (no layout shift).
 * It also exports the header logo without its tagline.
 */
import sharp from 'sharp';
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const SRC = path.join(ROOT, 'images');
const OUT = path.join(ROOT, 'public', 'images', 'work');
const MANIFEST = path.join(ROOT, 'src', 'data', 'images.json');
const WIDTHS = [480, 800, 1400];

// Images with an overlaid watermark (not a strip): crop this fraction off the bottom.
const FIXED_BOTTOM_CROP = { '3': 0.1 };
// Images used as-is: no strip detection, no tone treatment (the hero background).
const AS_IS = new Set(['hero_bg']);

/** Find the top row of a white metadata strip at the bottom of the image (or null). */
async function findStripTop(file) {
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const whiteFrac = (y) => {
    let n = 0;
    for (let x = 0; x < width; x++) if (data[y * width + x] > 225) n++;
    return n / width;
  };
  // The strip is white with small dark text, so every strip row is mostly white.
  // Photo rows are not. Find the LAST photo row in the bottom 30%: the strip starts below it.
  let lastPhotoRow = -1;
  for (let y = Math.floor(height * 0.7); y < height; y++) if (whiteFrac(y) < 0.4) lastPhotoRow = y;
  const stripHeight = height - 1 - lastPhotoRow;
  // Only treat it as a strip if it is a meaningful band (> 4% of the height).
  return stripHeight > height * 0.04 ? lastPhotoRow - Math.round(height * 0.006) : null;
}

async function run() {
  await mkdir(OUT, { recursive: true });
  const files = (await readdir(SRC)).filter((f) => /\.(jpe?g|png)$/i.test(f));
  const manifest = {};

  for (const f of files) {
    const id = path.parse(f).name;
    const file = path.join(SRC, f);
    const meta = await sharp(file).rotate().metadata();
    let cropHeight = meta.height;

    if (AS_IS.has(id)) { /* keep the full image */ }
    else if (FIXED_BOTTOM_CROP[id]) cropHeight = Math.round(meta.height * (1 - FIXED_BOTTOM_CROP[id]));
    else {
      const top = await findStripTop(file);
      if (top) cropHeight = top;
    }

    let base = sharp(file)
      .rotate()
      .extract({ left: 0, top: 0, width: meta.width, height: cropHeight });
    if (!AS_IS.has(id)) {
      base = base
        .normalise({ lower: 0.5, upper: 99.5 })      // even out exposure across the set
        .modulate({ brightness: 1.1, saturation: 0.98 }) // brighter, natural colour (corporate look)
        .sharpen({ sigma: 0.8 });                    // crisper detail on welds and edges
    }

    const variants = [];
    for (const w of WIDTHS) {
      const width = Math.min(w, meta.width);
      const outName = `${id}-${w}.webp`;
      const info = await base.clone().resize({ width }).webp({ quality: 72 }).toFile(path.join(OUT, outName));
      variants.push({ w: info.width, src: `/images/work/${outName}` });
    }
    manifest[id] = {
      width: meta.width,
      height: cropHeight,
      cropped: cropHeight !== meta.height,
      srcset: variants,
    };
    console.log(`${f.padEnd(9)} ${meta.width}x${meta.height} -> ${meta.width}x${cropHeight}${cropHeight !== meta.height ? '  (cropped)' : ''}`);
  }

  // Header logo without the tagline line (tagline sits in the bottom ~18%).
  const logo = path.join(ROOT, 'logo.png');
  const lm = await sharp(logo).metadata();
  const noTagline = await sharp(logo)
    .extract({ left: 0, top: 0, width: lm.width, height: Math.round(lm.height * 0.8) })
    .png()
    .toBuffer();
  const trimmed = await sharp(noTagline).trim().png().toBuffer();
  await sharp(trimmed).webp({ quality: 90, alphaQuality: 100 }).toFile(path.join(ROOT, 'public', 'logo-mark.webp'));
  console.log('logo-mark.webp written');

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`manifest -> ${path.relative(ROOT, MANIFEST)}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
