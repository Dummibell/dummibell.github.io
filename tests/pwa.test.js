import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root));
async function pngSize(path) {
  const bytes = await read(path);
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}
test('Apple touch icon is a 180 pixel PNG and is linked in the page', async () => {
  assert.deepEqual(await pngSize('apple-touch-icon.png'), [180, 180]);
  const html = (await read('index.html')).toString();
  assert.match(html, /rel="apple-touch-icon" sizes="180x180" href="\.\/apple-touch-icon\.png"/);
  assert.match(html, /viewport-fit=cover/);
});
test('standalone manifest references existing PNG icons at their declared sizes', async () => {
  const manifest = JSON.parse((await read('manifest.webmanifest')).toString());
  assert.equal(manifest.name, 'FORMA');
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    const [width, height] = icon.sizes.split('x').map(Number);
    assert.deepEqual(await pngSize(icon.src), [width, height]);
    assert.equal(icon.type, 'image/png');
  }
  await access(new URL('sw.js', root));
});
