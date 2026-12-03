import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstat, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const safeId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9._+-]{0,79}$/.test(value);
const safePath = value => typeof value === 'string' && value.length < 240 && !value.startsWith('/')
  && !value.includes('\\') && !value.includes(':') && value.split('/').every(part => part && part !== '.' && part !== '..');

async function inventory(root, directory = '') {
  const paths = [];
  for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
    const path = directory ? directory + '/' + entry.name : entry.name;
    const full = join(root, path);
    const info = await lstat(full);
    assert.ok(!info.isSymbolicLink(), 'Symlinks are forbidden: ' + path);
    if (entry.isDirectory()) {
      assert.ok(['assets', 'icons', 'releases', 'android-online-test'].includes(path.split('/')[0]), 'Unexpected directory: ' + path);
      paths.push(...await inventory(root, path));
    } else {
      assert.ok(info.isFile(), 'Unexpected filesystem entry: ' + path);
      paths.push(path);
    }
  }
  return paths.sort();
}

export async function verifyRelease(root, version, expectedArtifact) {
  root = resolve(root);
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const paths = await inventory(root);
  assert.ok(paths.includes('index.html') && paths.includes('manifest.webmanifest') && paths.includes('worker.js')
    && paths.includes('catalogue.json') && paths.includes('launcher-manifest.json'));
  const manifest = JSON.parse(await readFile(join(root, 'launcher-manifest.json'), 'utf8'));
  assert.equal(manifest.schema, 1);
  assert.equal(manifest.version, version);
  assert.equal(manifest.entry, 'index.html');
  assert.equal(manifest.webManifest, 'manifest.webmanifest');
  assert.ok(Number.isSafeInteger(manifest.budgetBytes) && manifest.budgetBytes <= 900 * 1024 * 1024);
  assert.ok(Number.isSafeInteger(manifest.totalBytes) && manifest.totalBytes <= manifest.budgetBytes);

  const expectedPath = path => path === 'index.html' || path === 'manifest.webmanifest' || path === 'worker.js'
    || path === 'catalogue.json' || path === 'launcher-manifest.json' || path === 'recovery-adapter.js'
    || path === 'emergency-diagnostics.js'
    || /^icons\/(?:dungeon-192|dungeon-512|dungeon-maskable-512)\.png$/.test(path)
    || /^assets\/index-[A-Za-z0-9_-]+\.(?:js|css)$/.test(path)
    || /^android-online-test\/(?:index\.html|catalogue\.json|release\.json|manifest\.webmanifest|emergency-diagnostics\.js|icons\/(?:dungeon-192|dungeon-512|dungeon-maskable-512)\.png|assets\/[A-Za-z0-9_-]+\.(?:js|css))$/.test(path)
    || /^releases\/[a-z0-9][a-z0-9._+-]{0,79}\/(?:release\.json|index\.html|recovery-bootstrap\.js|emergency-diagnostics\.js|manifest\.webmanifest|icons\/(?:dungeon-192|dungeon-512|dungeon-maskable-512)\.png|assets\/[A-Za-z0-9_-]+\.(?:js|css))$/.test(path);
  assert.ok(paths.every(expectedPath), 'Publication allowlist rejects one or more files.');
  const actualFiles = paths.filter(path => path !== 'launcher-manifest.json');
  const listed = manifest.files;
  assert.ok(Array.isArray(listed));
  assert.deepEqual(listed.map(file => file.path), actualFiles, 'Published inventory differs from actual files.');
  for (const file of listed) {
    assert.ok(safePath(file.path) && Number.isSafeInteger(file.size) && /^[a-f0-9]{64}$/.test(file.sha256));
    const bytes = await readFile(join(root, file.path));
    assert.equal(bytes.length, file.size, 'Size mismatch: ' + file.path);
    assert.equal(sha256(bytes), file.sha256, 'Digest mismatch: ' + file.path);
  }
  const totalBytes = listed.reduce((sum, file) => sum + file.size, 0);
  assert.equal(totalBytes, manifest.totalBytes);
  assert.ok(totalBytes < 1024 * 1024 * 1024, 'Pages hard site size limit exceeded.');
  const artifact = sha256(JSON.stringify(listed));
  assert.equal(manifest.artifact, artifact, 'Launcher artifact identity mismatch.');
  if (expectedArtifact) assert.equal(artifact, expectedArtifact, 'Compiled artifact identity mismatch.');

  const catalogue = JSON.parse(await readFile(join(root, 'catalogue.json'), 'utf8'));
  assert.equal(catalogue.schema, 1);
  assert.ok(Array.isArray(catalogue.packages) && catalogue.packages.length >= 2 && catalogue.packages.length <= 100);
  assert.equal(catalogue.latestId, 'dungeon-' + version, 'The launcher latest pointer must identify this build.');
  const ids = new Set();
  const versions = new Set();
  const releaseFiles = [];
  for (const item of catalogue.packages) {
    assert.ok(item && safeId(item.id) && !ids.has(item.id));
    assert.equal(Object.keys(item).sort().join(','), 'bytes,id,manifest,manifestSize,sha256,version',
      'Catalogue package record contains unsupported fields.');
    assert.match(item.version, /^\d+\.\d+\.\d+(?:\+[A-Za-z0-9.-]+)?$/);
    assert.ok(!versions.has(item.version));
    assert.ok(safePath(item.manifest) && item.manifest === 'releases/' + item.id + '/release.json');
    assert.ok(Number.isSafeInteger(item.manifestSize) && item.manifestSize > 0 && item.manifestSize <= 1024 * 1024
      && Number.isSafeInteger(item.bytes) && item.bytes > 0 && item.bytes <= 250 * 1024 * 1024);
    assert.match(item.sha256, /^[a-f0-9]{64}$/);
    ids.add(item.id); versions.add(item.version);
    const encodedManifest = await readFile(join(root, item.manifest));
    assert.equal(encodedManifest.length, item.manifestSize, 'Release manifest size mismatch: ' + item.id);
    assert.equal(sha256(encodedManifest), item.sha256, 'Release manifest digest mismatch: ' + item.id);
    const release = JSON.parse(encodedManifest);
    assert.equal(release.schema, 1);
    assert.equal(release.id, item.id);
    assert.equal(release.version, item.version);
    assert.equal(release.entry, 'index.html');
    assert.equal(release.webManifest, 'manifest.webmanifest');
    assert.ok(safePath(release.entry) && safePath(release.webManifest));
    assert.ok(release.provenance && typeof release.provenance.kind === 'string');
    assert.ok(release.files.length > 0 && release.files.every(file => safePath(file.path)));
    const packageFiles = await inventory(join(root, 'releases', item.id));
    assert.deepEqual(packageFiles, [...release.files.map(file => file.path), 'release.json'].sort(), 'Release package inventory mismatch: ' + item.id);
    let bytesTotal = 0;
    for (const file of release.files) {
      assert.ok(Number.isSafeInteger(file.size) && file.size >= 0 && /^[a-f0-9]{64}$/.test(file.sha256));
      const bytes = await readFile(join(root, 'releases', item.id, file.path));
      assert.equal(bytes.length, file.size, 'Package size mismatch: ' + item.id + '/' + file.path);
      assert.equal(sha256(bytes), file.sha256, 'Package digest mismatch: ' + item.id + '/' + file.path);
      bytesTotal += bytes.length;
    }
    assert.equal(bytesTotal, item.bytes);
    assert.ok(!release.files.some(file => /(?:^|\/)worker\.js$/.test(file.path)), 'Package registers a service worker: ' + item.id);
    const game = await readFile(join(root, 'releases', item.id, release.entry), 'utf8');
    assert.doesNotMatch(game, /src="\/?src\/main\.js/);
    if (item.id === 'dungeon-0.1.19-launcher-r04') {
      assert.equal(release.version, '0.1.19+launcher.r04');
      assert.equal(release.provenance.kind, 'adapted deployed release');
      assert.equal(release.provenance.sourceVersion, '0.1.19');
      assert.equal(release.provenance.sourceDeploymentCommit, '4b9296c14cbd60aed0f4b6c65c39bb1a00c4b40c');
      assert.equal(release.provenance.sourceWorkerKey, '57a854588f32c51bd815ebfdc91e87e24a92cbae370cffe59b1b62397d5ddb7d');
      assert.match(release.provenance.adaptationSha256, /^[a-f0-9]{64}$/);
      assert.match(release.provenance.adaptationFilesSha256, /^[a-f0-9]{64}$/);
      assert.ok(release.files.some(file => file.path === 'recovery-bootstrap.js'));
      assert.match(game, /recovery-bootstrap\.js/);
      const bootstrap = await readFile(join(root, 'releases', item.id, 'recovery-bootstrap.js'), 'utf8');
      assert.match(bootstrap, /\.\.\/\.\.\/recovery-adapter\.js/);
    } else {
      assert.match(game, /assets\/index-[A-Za-z0-9_-]+\.js/);
      const bootstrap = await readFile(join(root, 'releases', item.id, release.files.find(file => /^assets\/index-[A-Za-z0-9_-]+\.js$/.test(file.path)).path), 'utf8');
      assert.match(bootstrap, /not controlled by the Dungeon release worker/);
    }
    releaseFiles.push(...packageFiles.map(path => 'releases/' + item.id + '/' + path));
  }
  assert.ok(ids.has(catalogue.latestId));
  assert.ok(catalogue.packages.some(item => item.id === 'dungeon-' + version && item.version === version),
    'The current immutable package is missing from the catalogue.');
  assert.deepEqual(manifest.packages, [...ids].sort());
  assert.deepEqual(paths.filter(path => path.startsWith('releases/')).sort(), releaseFiles.sort(), 'Unknown or missing release files.');

  const rootManifest = JSON.parse(await readFile(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(rootManifest.id, './');
  assert.ok(rootManifest.start_url === './'
    || rootManifest.start_url === './releases/' + catalogue.latestId + '/index.html?package=' + encodeURIComponent(catalogue.latestId) + '&launcher=../../',
  'Root PWA start URL must remain at the launcher or target the verified current package.');
  assert.equal(rootManifest.scope, './');
  assert.equal(rootManifest.display, 'standalone');
  assert.equal(rootManifest.orientation, 'landscape');
  const html = await readFile(join(root, 'index.html'), 'utf8');
  assert.match(html, /Expedition library/);
  assert.doesNotMatch(html, /src="\/?src\/main\.js/);
  assert.match(html, /assets\/index-[A-Za-z0-9_-]+\.js/);
  const launcherScript = html.match(/<script[^>]+src="\.\/(assets\/index-[A-Za-z0-9_-]+\.js)"/);
  assert.ok(launcherScript);
  assert.match(await readFile(join(root, launcherScript[1]), 'utf8'), /release worker did not respond/);

  const worker = await readFile(join(root, 'worker.js'), 'utf8');
  const workerMatch = worker.match(/^const release = (\{[^\n]+\});$/m);
  assert.ok(workerMatch, 'Root release worker metadata is missing.');
  const workerRelease = JSON.parse(workerMatch[1]);
  assert.equal(workerRelease.version, version);
  assert.equal(workerRelease.migrationId, catalogue.latestId);
  assert.equal(workerRelease.recoveryId, 'dungeon-0.1.19-launcher-r04');
  const rootPaths = paths.filter(path => !path.startsWith('releases/') && !path.startsWith('android-online-test/')
    && path !== 'worker.js' && path !== 'launcher-manifest.json');
  const rootFiles = [];
  for (const path of rootPaths) {
    const bytes = await readFile(join(root, path));
    rootFiles.push({ path, size: bytes.length, sha256: sha256(bytes) });
  }
  assert.deepEqual(workerRelease.files, rootFiles, 'Root worker route inventory differs.');
  assert.equal(workerRelease.key, sha256(JSON.stringify(rootFiles)));
  assert.ok(!workerRelease.files.some(file => file.path.startsWith('android-online-test/')),
    'The parent launcher worker cannot own the dedicated online-test route.');
  const testRoot = join(root, 'android-online-test');
  const testManifest = JSON.parse(await readFile(join(testRoot, 'manifest.webmanifest'), 'utf8'));
  assert.equal(testManifest.name, 'Dungeon Android Online Test');
  assert.equal(testManifest.short_name, 'Dungeon Test');
  assert.equal(testManifest.id, './');
  assert.equal(testManifest.start_url, './', 'The installed online test must enter at its ordinary directory URL.');
  assert.equal(testManifest.scope, './');
  const testCatalogue = JSON.parse(await readFile(join(testRoot, 'catalogue.json'), 'utf8'));
  assert.equal(testCatalogue.schema, 1);
  assert.equal(testCatalogue.packages.length, 1);
  const testItem = testCatalogue.packages[0];
  assert.equal(testCatalogue.latestId, testItem.id);
  assert.match(testItem.id, /^dungeon-android-online-test-/);
  assert.equal(testItem.manifest, 'release.json');
  const testReleaseBytes = await readFile(join(testRoot, 'release.json'));
  assert.equal(testReleaseBytes.length, testItem.manifestSize);
  assert.equal(sha256(testReleaseBytes), testItem.sha256);
  const testRelease = JSON.parse(testReleaseBytes);
  assert.equal(testRelease.id, testItem.id);
  assert.equal(testRelease.version, testItem.version);
  assert.equal(testRelease.entry, 'index.html');
  assert.equal(testRelease.webManifest, 'manifest.webmanifest');
  assert.equal(testRelease.bytes, testItem.bytes);
  const testFiles = await inventory(testRoot);
  assert.deepEqual(testFiles, [...testRelease.files.map(file => file.path), 'catalogue.json', 'release.json'].sort());
  for (const file of testRelease.files) {
    const bytes = await readFile(join(testRoot, file.path));
    assert.equal(bytes.length, file.size, 'Online test file size mismatch: ' + file.path);
    assert.equal(sha256(bytes), file.sha256, 'Online test file digest mismatch: ' + file.path);
  }
  assert.ok(!testFiles.some(path => /(?:^|\/)worker\.js$/.test(path)), 'Online test must not contain a service worker.');
  const testHtml = await readFile(join(testRoot, 'index.html'), 'utf8');
  assert.match(testHtml, /manifest\.webmanifest/);
  assert.match(testHtml, /assets\/index-[A-Za-z0-9_-]+\.js/);
  assert.doesNotMatch(testHtml, /src="\/?src\/main\.js/);
  const testScript = testHtml.match(/<script[^>]+src="\.\/(assets\/index-[A-Za-z0-9_-]+\.js)"/);
  assert.ok(testScript, 'The online test entry script is missing.');
  const testBootstrap = await readFile(join(testRoot, testScript[1]), 'utf8');
  assert.ok(testBootstrap.includes(testItem.id), 'The fixed test identity is not embedded in the bootstrap.');
  assert.ok(testBootstrap.includes('assetBase:"../"'), 'The test asset base must come from trusted build configuration.');
  assert.doesNotMatch(testBootstrap, /searchParams|Online launch context rejected|serviceWorker/,
    'Test startup must not depend on query parameters or service-worker control.');
  const testGame = await readFile(join(testRoot, testRelease.files.find(file => /assets\/main-[A-Za-z0-9_-]+\.js$/.test(file.path)).path), 'utf8');
  assert.ok(testGame.includes('dungeon-android-online-test-') && testGame.includes('dungeon-expedition-save-v3'),
    'Test saves must use isolated local-storage keys.');
  const testSaveGate = await readFile(join(testRoot, testRelease.files.find(file => /assets\/recovery-save-gate-[A-Za-z0-9_-]+\.js$/.test(file.path)).path), 'utf8');
  assert.ok(testSaveGate.includes('dungeon-android-online-test-') && testSaveGate.includes('dungeon-expedition-save-v3'),
    'Test recovery checks must inspect isolated local-storage keys.');
  const testDiagnostics = await readFile(join(testRoot, testRelease.files.find(file => /assets\/diagnostics-[A-Za-z0-9_-]+\.js$/.test(file.path)).path), 'utf8');
  assert.ok(testDiagnostics.includes('dungeon-android-online-test-dungeon-client-diagnostics-v1'),
    'Test diagnostics must use isolated local-storage keys.');
  assert.match(worker, /self\.skipWaiting\(\)/);
  assert.match(worker, /new URL\('releases\/'/);
  return { version, key: workerRelease.key, packages: [...ids].sort(), files: listed, bytes: totalBytes, artifact };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root = 'dist', requestedVersion, expectedArtifact] = process.argv.slice(2);
  const publication = JSON.parse(await readFile(join(resolve(root), 'launcher-manifest.json'), 'utf8'));
  const version = requestedVersion || publication.version;
  console.log(JSON.stringify(await verifyRelease(root, version, expectedArtifact), null, 2));
}
