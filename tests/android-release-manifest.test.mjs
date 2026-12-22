import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifestUrl = new URL('../mobile/android/app/src/main/AndroidManifest.xml', import.meta.url);

test('Android release manifest declares INTERNET permission for API access', async () => {
  const manifest = await readFile(manifestUrl, 'utf8');
  assert.match(manifest, /<uses-permission\\s+android:name="android\\.permission\\.INTERNET"\\s*\\/>/);
});
