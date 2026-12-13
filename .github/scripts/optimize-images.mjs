// Converts images uploaded through Pages CMS into the AVIFs the site serves, then
// points the content files at the new names. Run by .github/workflows/pages.yml.
//   dist/assets/bts/*        -> display AVIF (1350px) + dist/assets/bts-full/* (2560px)
//   dist/assets/press/*      -> logo AVIF (600px, transparency kept); SVG logos are left alone
import {access, copyFile, mkdir, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const dist = path.resolve(import.meta.dirname, '../../dist');
const raster = /\.(jpe?g|png|webp|tiff?)$/i;
const renames = new Map();
const exists = file => access(file).then(() => true, () => false);
const slug = name => name.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'image';

async function freeName(dir, base) {
  let name = `${base}.avif`;
  for (let n = 2; await exists(path.join(dir, name)); n++) name = `${base}-${n}.avif`;
  return name;
}

async function convert(folder, outputs) {
  const dir = path.join(dist, 'assets', folder);
  for (const file of (await readdir(dir)).filter(name => raster.test(name))) {
    const input = path.join(dir, file);
    const name = await freeName(dir, slug(path.parse(file).name));
    // rotate() applies camera orientation; sharp converts embedded colour profiles to sRGB.
    const image = sharp(input, {failOn: 'none'}).rotate();
    for (const {dir: outDir, size, quality} of outputs(dir)) {
      await mkdir(outDir, {recursive: true});
      await image.clone()
        .resize({width: size, height: size, fit: 'inside', withoutEnlargement: true})
        .avif({quality, effort: 5})
        .toFile(path.join(outDir, name));
    }
    await rm(input);
    renames.set(`assets/${folder}/${file}`, `assets/${folder}/${name}`);
    console.log(`assets/${folder}/${file} -> ${name}`);
  }
}

const fullDir = path.join(dist, 'assets/bts-full');
await convert('bts', dir => [{dir, size: 1350, quality: 55}, {dir: fullDir, size: 2560, quality: 62}]);
await convert('press', dir => [{dir, size: 600, quality: 70}]);

// AVIFs uploaded directly still need a full-screen copy; drop copies whose photo was deleted.
const btsDir = path.join(dist, 'assets/bts');
for (const file of (await readdir(btsDir)).filter(name => name.endsWith('.avif'))) {
  if (!(await exists(path.join(fullDir, file)))) await copyFile(path.join(btsDir, file), path.join(fullDir, file));
}
for (const file of await readdir(fullDir)) {
  if (!(await exists(path.join(btsDir, file)))) await rm(path.join(fullDir, file));
}

if (renames.size) {
  const contentDir = path.join(dist, 'content');
  for (const file of (await readdir(contentDir)).filter(name => name.endsWith('.json'))) {
    const target = path.join(contentDir, file);
    const before = await readFile(target, 'utf8');
    let after = before;
    for (const [from, to] of renames) after = after.replaceAll(from, to);
    if (after !== before) await writeFile(target, after);
  }
}
