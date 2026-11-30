import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import sharp from 'sharp';

const html = readFileSync('dist/index.html', 'utf8');
const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const gallery = JSON.parse(html.match(/id="gallery-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
for (const path of ['about', 'now', 'photos', 'archive', 'tags', 'posts/hello-world', 'posts/notes-from-the-desk', 'posts/a-line-for-the-archive']) {
  assert(!existsSync(`dist/${path}/index.html`), `Template route still published: ${path}`);
  assert(!sitemap.includes(`org/${path}/`), `Template route in sitemap: ${path}`);
}
assert(!sitemap.includes('github.io'));
const rss = readFileSync('dist/rss.xml', 'utf8');
for (const slug of ['hello-world', 'notes-from-the-desk', 'a-line-for-the-archive']) {
  assert(!rss.includes(`/posts/${slug}/`), 'Sample posts leaked into RSS');
}
assert(!/surounding/.test(html));
assert(!/<img[^>]+class="viewer-image"[^>]+src=/.test(html), 'Hidden viewer preloads an original');
const field = html.split('<!-- GALLERY_START -->')[1].split('<!-- GALLERY_END -->')[0];
assert(!/<img[^>]+src="\/images\//.test(field), 'Field loads full-size photos');
let originals = 0, previews = 0;
for (const photo of gallery) {
  const file = 'dist' + photo.preview;
  previews += statSync(file).size;
  originals += statSync('dist' + photo.src.split('?')[0]).size;
  const metadata = await sharp(file).metadata();
  assert(metadata.width <= 800 && metadata.height <= 800);
  assert(Math.abs(metadata.width / metadata.height / (photo.width / photo.height) - 1) < .01, 'Photo proportions changed');
  assert(!metadata.exif && !metadata.xmp, 'Preview retains private metadata');
}
assert(previews <= originals * .15, 'Field images exceed the performance budget');
console.log(`Build checks passed: template routes absent; canonical sitemap; no sample RSS posts; original photos deferred; ${previews} preview bytes vs ${originals} original bytes.`);
