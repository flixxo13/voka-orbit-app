// Run after npm run build; no browser or extra dependency required.
import { strict as assert } from 'node:assert';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

const root = resolve('dist');
const read = (file) => readFile(resolve(root, file));
const text = async (file) => (await read(file)).toString('utf8');
const manifest = JSON.parse(await text('manifest.webmanifest'));
const html = await text('index.html');
const sw = await text('sw.js');
const entries = [...sw.matchAll(/url:\s*"([^"]+)"/g)].map((m) => m[1]);
assert(entries.length > 0, 'No Workbox precache entries');
assert.equal(new Set(entries).size, entries.length, 'Duplicate precache entries');
const cached = new Set(entries);
async function checkLocal(path) {
  const file = resolve(root, path);
  assert(relative(root, file) && !relative(root, file).startsWith(`..${sep}`), `Nonlocal asset: ${path}`);
  assert((await read(path)).length > 0, `Empty asset: ${path}`);
  assert(cached.has(path), `Asset not explicitly precached: ${path}`);
}
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'de');
assert.equal(manifest.start_url, '/');
assert.equal(manifest.scope, '/');
for (const size of [192, 512]) {
  const icon = manifest.icons.find((i) => i.sizes === `${size}x${size}` && i.type === 'image/png');
  assert(icon, `Missing manifest icon ${size}`);
  await checkLocal(icon.src);
  const png = await read(icon.src);
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), size);
  assert.equal(png.readUInt32BE(20), size);
  if (size === 512) assert(icon.purpose.split(' ').includes('maskable'));
}
for (const path of ['index.html','manifest.webmanifest','registerSW.js','vokaorbit-icon.svg','apple-touch-icon.png','licenses/plus-jakarta-sans-OFL.txt']) await checkLocal(path);
const apple = await read('apple-touch-icon.png');
assert.equal(apple.readUInt32BE(16),180); assert.equal(apple.readUInt32BE(20),180);
assert(html.includes('href="/vokaorbit-icon.svg"') && html.includes('href="/apple-touch-icon.png"'));
assert((await text('licenses/plus-jakarta-sans-OFL.txt')).includes('SIL OPEN FONT LICENSE'));
const assets = await readdir(resolve(root,'assets'));
const fonts = assets.filter((f) => f.endsWith('.woff2'));
assert(fonts.some(f=>f.includes('latin-wght-normal')) && fonts.some(f=>f.includes('latin-wght-italic')), 'Latin font assets missing');
for (const f of fonts) await checkLocal(`assets/${f}`);
for (const f of assets.filter(f=>f.endsWith('.css'))) {
  const css = await text(`assets/${f}`);
  assert(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(css), 'External Google Fonts reference');
  assert(css.includes('Plus Jakarta Sans Variable'), 'Local font family missing');
}
for (const f of assets.filter(f=>/\.(js|css)$/.test(f))) await checkLocal(`assets/${f}`);
console.log(`PWA assets PASS: ${entries.length} unique precache entries, ${fonts.length} emitted WOFF2 assets, manifest icons verified, local font/license and runtime assets present.`);
