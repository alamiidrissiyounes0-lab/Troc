import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createManifest, verifyManifest } from '../scripts/release-manifest.js';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'troc-manifest-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'docs'));
  await writeFile(join(root, 'README.md'), 'TROC');
  await writeFile(join(root, 'docs', 'state.md'), '3.5');
  return root;
}

test('creates a sorted SHA-256 manifest with sizes', async (t) => {
  const root = await fixture(t);
  const manifest = await createManifest(root);
  assert.deepEqual(manifest.files.map((x) => x.path), ['docs/state.md', 'README.md']);
  assert.ok(manifest.files.every((x) => /^[a-f0-9]{64}$/.test(x.sha256) && x.size > 0));
});

test('verifies an unchanged release', async (t) => {
  const root = await fixture(t);
  const manifest = await createManifest(root);
  assert.deepEqual(await verifyManifest(root, manifest), { ok: true, checked: 2, missing: [], added: [], changed: [] });
});

test('detects a changed file', async (t) => {
  const root = await fixture(t);
  const manifest = await createManifest(root);
  await writeFile(join(root, 'README.md'), 'modified');
  const result = await verifyManifest(root, manifest);
  assert.equal(result.ok, false);
  assert.deepEqual(result.changed, ['README.md']);
});

test('detects missing and added files', async (t) => {
  const root = await fixture(t);
  const manifest = await createManifest(root);
  await rm(join(root, 'README.md'));
  await writeFile(join(root, 'extra.txt'), 'extra');
  const result = await verifyManifest(root, manifest);
  assert.deepEqual(result.missing, ['README.md']);
  assert.deepEqual(result.added, ['extra.txt']);
});

test('rejects an invalid manifest format', async (t) => {
  const root = await fixture(t);
  await assert.rejects(() => verifyManifest(root, { format: 2, files: [] }), /INVALID_RELEASE_MANIFEST/);
});

test('excludes generated Flutter and Android workspace artifacts', async (t) => {
  const root = await fixture(t);
  await mkdir(join(root, 'mobile', '.dart_tool', 'flutter_build'), { recursive: true });
  await mkdir(join(root, 'mobile', 'build', 'outputs'), { recursive: true });
  await writeFile(join(root, 'mobile', '.dart_tool', 'flutter_build', 'cache.bin'), 'generated cache');
  await writeFile(join(root, 'mobile', 'build', 'outputs', 'app.apk'), 'generated apk');
  await writeFile(join(root, 'mobile', '.flutter-plugins-dependencies'), '{}');
  await mkdir(join(root, 'mobile', '.idea', 'libraries'), { recursive: true });
  await mkdir(join(root, 'mobile', 'android', '.gradle', 'cache'), { recursive: true });
  await mkdir(join(root, 'mobile', 'android', 'app', 'src', 'main', 'java', 'io', 'flutter', 'plugins'), { recursive: true });
  await writeFile(join(root, 'mobile', '.idea', 'libraries', 'Dart_SDK.xml'), 'generated IDE config');
  await writeFile(join(root, 'mobile', 'android', '.gradle', 'cache', 'state.bin'), 'generated Gradle cache');
  await writeFile(join(root, 'mobile', '.metadata'), 'generated Flutter metadata');
  await writeFile(join(root, 'mobile', 'analysis_options.yaml'), 'Flutter linter configuration');
  await writeFile(join(root, 'mobile', '.gitignore'), 'generated Flutter ignore');
  await writeFile(join(root, 'mobile', 'pubspec.lock'), 'generated dependency lock');
  await writeFile(join(root, 'mobile', 'troc_mobile.iml'), 'generated IDE project');
  await writeFile(join(root, 'mobile', 'android', 'troc_mobile_android.iml'), 'generated IDE project');
  await writeFile(join(root, 'mobile', 'android', 'local.properties'), 'sdk.dir=/temporary');
  await writeFile(join(root, 'mobile', 'android', 'gradlew'), 'generated wrapper');
  await writeFile(join(root, 'mobile', 'android', 'gradlew.bat'), 'generated wrapper');
  await writeFile(join(root, 'mobile', 'android', 'gradle-wrapper.jar'), 'generated wrapper');
  await writeFile(join(root, 'mobile', 'android', 'app', 'src', 'main', 'java', 'io', 'flutter', 'plugins', 'GeneratedPluginRegistrant.java'), 'generated plugin registrant');
  const manifest = await createManifest(root);
  assert.deepEqual(manifest.files.map((x) => x.path), ['docs/state.md', 'README.md']);
});
