import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdir, access } from 'node:fs/promises';
import sharp from 'sharp';
import { pathToFileURL } from 'node:url';

// Astro bundles this module into a different directory during prerendering.
const root = pathToFileURL(process.cwd() + '/');
const directory = new URL('public/photo-previews/', root);

export function photoPreview(photo) {
  const original = new URL('public' + photo.src.split('?')[0], root);
  const hash = createHash('sha256').update(readFileSync(original)).update('webp-800-q76-v1').digest('hex').slice(0, 20);
  return `/photo-previews/${hash}.webp`;
}

// Run for every build so photographs added with the local editor are optimized too.
// Sharp strips camera metadata by default; original photos remain untouched.
export async function prepareGallery() {
  const gallery = JSON.parse(readFileSync(new URL('src/data/gallery.json', root), 'utf8'));
  await mkdir(directory, { recursive: true });
  await Promise.all(gallery.map(async photo => {
    const target = new URL('public' + photoPreview(photo), root);
    try { await access(target); return; } catch {}
    await sharp(new URL('public' + photo.src.split('?')[0], root).pathname)
      .rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 76 }).toFile(target.pathname);
  }));
}
