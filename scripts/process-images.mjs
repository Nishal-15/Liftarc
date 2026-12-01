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

  // Favicons: the logo's tall "L" on a white rounded square
  const tm = await sharp(trimmed).metadata();
  const scale = tm.width / 570; // crop box was measured on the 570px-wide mark
  const letterL = await sharp(trimmed)
    .extract({ left: Math.round(84 * scale), top: 0, width: Math.round(76 * scale), height: tm.height })
    .resize({ height: 400, fit: 'inside' })
    .png()
    .toBuffer();
  const tile = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="96" fill="#ffffff"/></svg>');
  const icon512 = await sharp(tile).composite([{ input: letterL, gravity: 'center' }]).png().toBuffer();
  for (const [name, size] of [['favicon-32.png', 32], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['icon-512.png', 512]]) {
    await sharp(icon512).resize(size, size).png().toFile(path.join(ROOT, 'public', name));
  }
  console.log('favicons written');

  // PDF watermark: full logo (with tagline), tilted and faded to ~13% opacity
  const tilted = await sharp(logo)
    .resize({ width: 1400 })
    .rotate(-22, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 3; i < tilted.data.length; i += 4) tilted.data[i] = Math.round(tilted.data[i] * 0.13);
  await sharp(tilted.data, { raw: tilted.info }).png({ compressionLevel: 9 }).toFile(path.join(ROOT, 'public', 'pdf-watermark.png'));
  console.log('pdf-watermark.png written');

  // Social share image (1200x630): logo + headline on white, workshop photo on the right
  const ogPhoto = await sharp(path.join(SRC, '13.jpeg'))
    .resize(520, 630, { fit: 'cover', position: 'centre' })
    .modulate({ brightness: 1.08 })
    .jpeg()
    .toBuffer();
  const ogText = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="680" height="630">
    <rect width="680" height="630" fill="#ffffff"/>
    <rect x="64" y="250" width="44" height="5" rx="2" fill="#00A651"/>
    <text x="64" y="320" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="800" fill="#0f172a">Steel fabrication</text>
    <text x="64" y="384" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="800" fill="#0f172a">&amp; welding in</text>
    <text x="64" y="448" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="800" fill="#007bbd">Coimbatore</text>
    <text x="64" y="512" font-family="Arial, Helvetica, sans-serif" font-size="24" fill="#475569">TIG/MIG welding · Structural · Sheet metal · SPM</text>
    <text x="64" y="560" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="700" fill="#0f172a">+91 77080 84027 · Since 2016</text>
  </svg>`);
  const ogLogo = await sharp(trimmed).resize({ width: 470 }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#ffffff' } })
    .composite([
      { input: ogText, left: 0, top: 0 },
      { input: ogLogo, left: 58, top: 110 },
      { input: ogPhoto, left: 680, top: 0 },
    ])
    .jpeg({ quality: 86 })
    .toFile(path.join(ROOT, 'public', 'og-image.jpg'));
  console.log('og-image.jpg written');

  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`manifest -> ${path.relative(ROOT, MANIFEST)}`);
}

run().catch((e) => { console.error(e); process.exit(1); });
