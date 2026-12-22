import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_MANIFEST = 'RELEASE_MANIFEST.json';
const EXCLUDED = new Set([
  '.git', 'node_modules', '.DS_Store', '.dart_tool',
  '.flutter-plugins', '.flutter-plugins-dependencies', 'build',
  '.gradle', '.idea', '.metadata', 'local.properties',
  'gradlew', 'gradlew.bat', 'gradle-wrapper.jar',
  'GeneratedPluginRegistrant.java',
]);
const EXCLUDED_PATHS = new Set(['mobile/.gitignore', 'mobile/pubspec.lock', 'mobile/analysis_options.yaml']);

async function walk(root, current = root) {
  const entries = await readdir(current, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const path = relative(root, join(current, entry.name)).split('\\').join('/');
    if (EXCLUDED.has(entry.name) || EXCLUDED_PATHS.has(path) || entry.name.endsWith('.iml') || entry.name === DEFAULT_MANIFEST) continue;
    const full = join(current, entry.name);
    if (entry.isDirectory()) files.push(...await walk(root, full));
    else if (entry.isFile()) files.push(relative(root, full).split('\\').join('/'));
  }
  return files;
}

export async function createManifest(root) {
  const files = await walk(resolve(root));
  const entries = [];
  for (const path of files) {
    const bytes = await readFile(join(root, path));
    entries.push({ path, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  return { format: 1, algorithm: 'sha256', files: entries };
}

export async function verifyManifest(root, manifest) {
  if (!manifest || manifest.format !== 1 || manifest.algorithm !== 'sha256' || !Array.isArray(manifest.files)) {
    throw new Error('INVALID_RELEASE_MANIFEST');
  }
  const actual = await createManifest(root);
  const expectedByPath = new Map(manifest.files.map((item) => [item.path, item]));
  const actualByPath = new Map(actual.files.map((item) => [item.path, item]));
  const missing = [...expectedByPath.keys()].filter((path) => !actualByPath.has(path));
  const added = [...actualByPath.keys()].filter((path) => !expectedByPath.has(path));
  const changed = [...expectedByPath.keys()].filter((path) => actualByPath.has(path) &&
    (expectedByPath.get(path).sha256 !== actualByPath.get(path).sha256 || expectedByPath.get(path).size !== actualByPath.get(path).size));
  return { ok: missing.length === 0 && added.length === 0 && changed.length === 0, checked: actual.files.length, missing, added, changed };
}

async function main() {
  const root = process.cwd();
  const mode = process.argv[2];
  const manifestPath = resolve(root, process.argv[3] || DEFAULT_MANIFEST);
  if (mode === '--write') {
    const manifest = await createManifest(root);
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'w' });
    process.stdout.write(`MANIFEST_WRITTEN ${manifest.files.length}\n`);
    return;
  }
  if (mode === '--verify') {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const result = await verifyManifest(root, manifest);
    process.stdout.write(`MANIFEST_${result.ok ? 'OK' : 'MISMATCH'} checked=${result.checked} missing=${result.missing.length} added=${result.added.length} changed=${result.changed.length} changed_paths=${result.changed.join(',')} missing_paths=${result.missing.join(',')} added_paths=${result.added.join(',')}\n`);
    if (!result.ok) process.exitCode = 1;
    return;
  }
  throw new Error('USAGE: node scripts/release-manifest.js --write|--verify [manifest-path]');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
