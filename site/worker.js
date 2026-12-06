const release = {"version":"0.1.60","migrationVersion":"0.1.60","launcherVersion":"c267446a62a1a9405c31df1bf8a32e4c853e4d9240db462ef0fe9043ed40a0ef","key":"c267446a62a1a9405c31df1bf8a32e4c853e4d9240db462ef0fe9043ed40a0ef","files":[{"path":"assets/index-D6dqqdq4.js","size":42013,"sha256":"b036ad4bc8f6db4be1d9d219c008c4c5c015370499bb564a799f816270f09c9f"},{"path":"assets/index-DTSfoVsy.js","size":1294979,"sha256":"0cf9001eb46b310047e63787bba16e9376ca8104da30b4a596812ee96c340f79"},{"path":"assets/index-DnAQUmeP.css","size":21901,"sha256":"55e9e027c418effb69d7c6650a4b2d8f3a71972c77831f069652728ff48631f5"},{"path":"assets/index-zQ73H50q.css","size":2480,"sha256":"32cce54321e98c4e059003d06718122c9efb5668c3f64e024c31c27cbaba3b37"},{"path":"emergency-diagnostics.js","size":2597,"sha256":"b11f7766fe86edc30c341cf059231ce6f8a0c82cf663cc84a3a98e447fe1d3e2"},{"path":"icons/dungeon-192.png","size":2846,"sha256":"eadb3fb3306fa978d7632d3859025510149f2fcc217e65ae78fec604bbfd1d7b"},{"path":"icons/dungeon-512.png","size":5663,"sha256":"4aacac45d4df3f46c6f0e8c70a2a78ff05cded094a9a04e272c0bcbc70468a57"},{"path":"icons/dungeon-maskable-512.png","size":5663,"sha256":"4aacac45d4df3f46c6f0e8c70a2a78ff05cded094a9a04e272c0bcbc70468a57"},{"path":"index.html","size":2387,"sha256":"642c97688aa8e049195c0169d48d6737531d18e7b34317b18b67c94ce378213c"},{"path":"manifest.webmanifest","size":664,"sha256":"40c697df1ec59c2994531442adfa9dec3e0e45b22fc2c6a0ac3a37efc3e5bb76"},{"path":"recovery-adapter.js","size":33217,"sha256":"68556559bee03979b4f95b88df0ee0e41dae4747dfd7724a1556d5f6818e1069"}],"migrationId":"dungeon-0.1.60","recoveryId":"dungeon-0.1.19-launcher-r04"};
const scope = new URL(self.registration.scope);
const rootFiles = new Map(release.files.map(file => [new URL(file.path, scope).href, file]));
const rootCache = 'dungeon-launcher:' + release.key;
const packagePrefix = 'dungeon-package:';
const catalogueURL = new URL('catalogue.json', scope).href;
const markerURL = new URL('.dungeon-ready', scope).href;
const migrationId = release.migrationId;
const recoveryId = release.recoveryId;
let attemptSequence = 0;
const inflight = new Map();
const cancelledAttempts = new Map();
const maxPackageBytes = 250 * 1024 * 1024;
const maxCatalogueBytes = 1024 * 1024;
const maxManifestBytes = 2 * 1024 * 1024;
let catalogueSnapshot;
let lastCatalogueCheck = 0;
const integrityVerified = new Map();

const safePath = value => typeof value === 'string' && value.length < 240 && !value.startsWith('/')
  && !value.includes('\\') && !value.includes(':') && !value.includes('%') && value.split('/').every(part => part && part !== '.' && part !== '..');
const digest = async bytes => {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
};
const cacheFor = (id, manifestHash) => packagePrefix + id + ':' + manifestHash;

async function verifiedFetch(url, file, shared) {
  const target = new URL(url);
  if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname) || target.search || target.hash) throw new Error('Cross-origin package path rejected.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (shared?.aborted) throw new DOMException('Cancelled', 'AbortError');
  shared?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(target.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'error', signal: controller.signal });
    if (response.status !== 200 || response.type === 'opaqueredirect') throw new Error('Package file request failed.');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.size || await digest(bytes) !== file.sha256) throw new Error('Package file integrity failed: ' + file.path);
    return new Response(bytes, { status: 200, headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream' } });
  } finally { clearTimeout(timeout); shared?.removeEventListener('abort', abort); }
}

async function boundedFetch(url, maxBytes, timeoutMs = 15000) {
  const target = new URL(url);
  if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname) || target.search || target.hash) {
    throw new Error('Release metadata path rejected.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'error', signal: controller.signal });
    if (response.status !== 200 || response.type === 'opaqueredirect'
      || response.url && new URL(response.url).origin !== scope.origin) throw new Error('Release metadata request failed.');
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Release metadata body is unavailable.');
    const chunks = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) { await reader.cancel(); throw new Error('Release metadata exceeds its size limit.'); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    return new Response(bytes, { status: 200, headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/json' } });
  } finally { clearTimeout(timeout); }
}

async function installRoot() {
  const cache = await caches.open(rootCache);
  const hadMarker = await cache.match(markerURL);
  try {
    for (const [url, file] of rootFiles) {
      const existing = await cache.match(url);
      if (existing) {
        const bytes = await existing.clone().arrayBuffer();
        if (bytes.byteLength === file.size && await digest(bytes) === file.sha256) continue;
      }
      let reused = null;
      for (const name of (await caches.keys()).filter(value => value.startsWith('dungeon-launcher:') && value !== rootCache)) {
        const prior = await (await caches.open(name)).match(url);
        if (!prior) continue;
        const bytes = await prior.clone().arrayBuffer();
        if (bytes.byteLength === file.size && await digest(bytes) === file.sha256) { reused = prior; break; }
      }
      if (reused) { await cache.put(url, reused); continue; }
      await cache.put(url, await verifiedFetch(url, file));
    }
    await cache.put(markerURL, new Response(null, { headers: { 'X-Dungeon-Release': release.key } }));
  } catch (error) {
    if (!hadMarker) await caches.delete(rootCache);
    throw error;
  }
}

async function rootComplete() {
  const cache = await caches.open(rootCache);
  const marker = await cache.match(markerURL);
  if (marker?.headers.get('X-Dungeon-Release') !== release.key) return false;
  for (const [url, file] of rootFiles) {
    const response = await cache.match(url);
    if (!response) return false;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.size || await digest(bytes) !== file.sha256) return false;
  }
  return true;
}

async function readRootFile(url, file) {
  const cache = await caches.open(rootCache);
  const cached = await cache.match(url);
  if (cached) {
    const bytes = await cached.clone().arrayBuffer();
    if (bytes.byteLength === file.size && await digest(bytes) === file.sha256) return cached;
  }
  const repaired = await verifiedFetch(url, file);
  await cache.put(url, repaired.clone());
  return repaired;
}

async function loadCatalogue(force = false) {
  if (!force && catalogueSnapshot && Date.now() - lastCatalogueCheck < 60000) return catalogueSnapshot;
  const cache = await caches.open(rootCache);
  let response;
  try {
    response = await boundedFetch(catalogueURL, maxCatalogueBytes);
    const bytes = await response.arrayBuffer();
    const value = JSON.parse(new TextDecoder().decode(bytes));
    validateCatalogue(value);
    await cache.put(catalogueURL, new Response(bytes, { headers: { 'Content-Type': 'application/json' } }));
    catalogueSnapshot = value;
    lastCatalogueCheck = Date.now();
    return value;
  } catch (error) {
    const cached = await cache.match(catalogueURL);
    if (!cached) throw error;
    response = cached;
  }
  const bytes = await response.clone().arrayBuffer();
  const value = JSON.parse(new TextDecoder().decode(bytes));
  validateCatalogue(value);
  catalogueSnapshot = value;
  lastCatalogueCheck = Date.now();
  return value;
}

function validateCatalogue(value) {
  if (!value || value.schema !== 1 || !Array.isArray(value.packages) || value.packages.length < 1 || value.packages.length > 100
    || Object.keys(value).sort().join(',') !== 'latestId,packages,schema') throw new Error('Catalogue schema rejected.');
  const seen = new Set();
  const versions = new Set();
  for (const item of value.packages) {
    if (!item || !/^[a-z0-9][a-z0-9._+-]{0,79}$/.test(item.id) || seen.has(item.id)
      || !/^\d+\.\d+\.\d+(?:\+[A-Za-z0-9.-]+)?$/.test(item.version) || !safePath(item.manifest)
      || versions.has(item.version) || Object.keys(item).sort().join(',') !== 'bytes,id,manifest,manifestSize,sha256,version'
      || !/^[a-f0-9]{64}$/.test(item.sha256) || !Number.isSafeInteger(item.manifestSize) || item.manifestSize < 1 || item.manifestSize > 1024 * 1024
      || !Number.isSafeInteger(item.bytes) || item.bytes < 1 || item.bytes > maxPackageBytes) throw new Error('Catalogue package rejected.');
    const url = new URL(item.manifest, scope);
    if (item.manifest !== 'releases/' + item.id + '/release.json' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname) || url.search || url.hash) throw new Error('Catalogue path rejected.');
    seen.add(item.id);
    versions.add(item.version);
  }
  if (!seen.has(value.latestId)) throw new Error('Catalogue latest identity rejected.');
}

async function loadManifest(item, { network = true } = {}) {
  const url = new URL(item.manifest, scope);
  let bytes;
  try {
    if (!network) throw new Error('Use retained release metadata.');
    const response = await boundedFetch(url.href, maxManifestBytes);
    bytes = await response.arrayBuffer();
    if (bytes.byteLength > maxManifestBytes || bytes.byteLength !== item.manifestSize || await digest(bytes) !== item.sha256) {
      throw new Error('Release manifest integrity failed.');
    }
  } catch (error) {
    const cached = await (await caches.open(cacheFor(item.id, item.sha256))).match(url.href);
    if (!cached) throw error;
    bytes = await cached.arrayBuffer();
    if (bytes.byteLength > maxManifestBytes || bytes.byteLength !== item.manifestSize || await digest(bytes) !== item.sha256) {
      throw new Error('Cached release manifest integrity failed.');
    }
  }
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  if (!manifest || manifest.schema !== 1 || manifest.id !== item.id || manifest.version !== item.version
    || !safePath(manifest.entry) || !safePath(manifest.webManifest) || !Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 300
    || typeof manifest.saveFormat !== 'string' || !Array.isArray(manifest.compatibleSaveFormats) || manifest.compatibleSaveFormats.some(value => typeof value !== 'string')
    || !manifest.provenance || typeof manifest.provenance.kind !== 'string') {
    throw new Error('Release manifest schema rejected.');
  }
  if (Object.keys(manifest).sort().join(',') !== 'bytes,bytesLabel,compatibleSaveFormats,entry,files,id,provenance,saveFormat,schema,version,webManifest') {
    throw new Error('Release manifest contains unexpected fields.');
  }
  const paths = new Set();
  let total = 0;
  for (const file of manifest.files) {
    if (!file || !safePath(file.path) || paths.has(file.path) || !Number.isSafeInteger(file.size) || file.size < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) {
      throw new Error('Release inventory rejected.');
    }
    const target = new URL('releases/' + item.id + '/' + file.path, scope);
    if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname)) throw new Error('Release file escaped its package directory.');
    paths.add(file.path); total += file.size;
  }
  if (!paths.has(manifest.entry) || !paths.has(manifest.webManifest) || total !== item.bytes) throw new Error('Release inventory is incomplete.');
  const cache = await caches.open(cacheFor(item.id, item.sha256));
  await cache.put(url.href, new Response(bytes, { headers: { 'Content-Type': 'application/json' } }));
  return manifest;
}

async function hasPackage(item, manifest) {
  const cache = await caches.open(cacheFor(item.id, item.sha256));
  const marker = await cache.match(new URL('.ready', scope).href);
  if (marker?.headers.get('X-Dungeon-Package') !== item.sha256) { integrityVerified.delete(item.id); return false; }
  if (integrityVerified.get(item.id) === item.sha256) return true;
  for (const file of manifest.files) {
    const url = new URL('releases/' + item.id + '/' + file.path, scope).href;
    const response = await cache.match(url);
    if (!response) { integrityVerified.delete(item.id); return false; }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.size || await digest(bytes) !== file.sha256) { integrityVerified.delete(item.id); return false; }
  }
  integrityVerified.set(item.id, item.sha256);
  return true;
}

async function prepare(item, clientId = 'migration', attemptId = 'migration:' + clientId) {
  if (typeof attemptId !== 'string' || !attemptId || attemptId.length > 160) attemptId = 'worker-attempt-' + (++attemptSequence);
  const attemptKey = clientId + '\n' + attemptId;
  if (cancelledAttempts.has(attemptKey)) return { ready: false, cancelled: true, attemptId };
  const manifest = await loadManifest(item);
  if (await hasPackage(item, manifest)) return cancelledAttempts.has(attemptKey)
    ? { ready: false, cancelled: true, attemptId }
    : { ready: true, sha256: item.sha256, attemptId };
  if (cancelledAttempts.has(attemptKey)) return { ready: false, cancelled: true, attemptId };
  if (inflight.has(item.id)) {
    const job = inflight.get(item.id);
    job.attempts.set(attemptId, clientId);
    const result = await job.promise;
    return job.attempts.has(attemptId) ? { ...result, attemptId } : { ready: false, cancelled: true, attemptId };
  }
  const controller = new AbortController();
  const jobState = { controller, attempts: new Map([[attemptId, clientId]]), promise: null };
  const prepareTimeout = setTimeout(() => controller.abort(), 120000);
  const job = (async () => {
    const cacheName = cacheFor(item.id, item.sha256);
    const cache = await caches.open(cacheName);
    const marker = new URL('.ready', scope).href;
    await cache.delete(marker);
    integrityVerified.delete(item.id);
    try {
      for (const file of manifest.files) {
        const url = new URL('releases/' + item.id + '/' + file.path, scope).href;
        const existing = await cache.match(url);
        if (existing) {
          const bytes = await existing.clone().arrayBuffer();
          if (bytes.byteLength === file.size && await digest(bytes) === file.sha256) continue;
          await cache.delete(url);
        }
        await cache.put(url, await verifiedFetch(url, file, controller.signal));
      }
      for (const file of manifest.files) {
        if (!await cache.match(new URL('releases/' + item.id + '/' + file.path, scope).href)) throw new Error('Package did not complete.');
      }
      if (controller.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      await cache.put(marker, new Response(null, { headers: { 'X-Dungeon-Package': item.sha256 } }));
      integrityVerified.set(item.id, item.sha256);
      return { ready: true, sha256: item.sha256 };
    } catch (error) {
      throw error;
    }
  })();
  jobState.promise = job;
  inflight.set(item.id, jobState);
  try {
    const result = await job;
    return jobState.attempts.has(attemptId) ? { ...result, attemptId } : { ready: false, cancelled: true, attemptId };
  } finally { clearTimeout(prepareTimeout); if (inflight.get(item.id) === jobState) inflight.delete(item.id); }
}

async function message(data, source) {
  if (data.type === 'cancel') {
    if (typeof data.attemptId !== 'string' || !data.attemptId || !source?.id) return { cancelled: false };
    const key = source.id + '\n' + data.attemptId;
    cancelledAttempts.set(key, Date.now());
    while (cancelledAttempts.size > 1000) cancelledAttempts.delete(cancelledAttempts.keys().next().value);
    const job = inflight.get(data.id);
    if (job?.attempts.get(data.attemptId) === source.id) {
      job.attempts.delete(data.attemptId);
      if (job.attempts.size === 0) job.controller.abort();
    }
    return { cancelled: true };
  }
  if (data.type === 'activate') {
    if (data.version !== release.launcherVersion || data.key !== release.key || !await rootComplete()) return { state: 'blocked', detail: 'The launcher release changed or is incomplete.' };
    await self.skipWaiting();
    return { state: 'activating' };
  }
  if (!await rootComplete()) return { state: 'error', detail: 'The verified launcher copy is incomplete.' };
  if (data.type === 'upgrade-status') return { state: 'ready', version: release.launcherVersion, key: release.key };
  const catalogue = await loadCatalogue(data.type === 'refresh');
  if (data.type === 'catalogue' || data.type === 'refresh') {
    return catalogue;
  }
  if (data.type === 'latest-local') {
    const ordered = [...catalogue.packages].sort((left, right) => {
      const a = left.version.split('+', 1)[0].split('.').map(Number);
      const b = right.version.split('+', 1)[0].split('.').map(Number);
      for (let index = 0; index < 3; index += 1) if (a[index] !== b[index]) return b[index] - a[index];
      return right.version.localeCompare(left.version);
    });
    for (const item of ordered) {
      try {
        const manifest = await loadManifest(item, { network: false });
        if (await hasPackage(item, manifest)) return { id: item.id, version: item.version };
      } catch { /* this historical package has no retained verified metadata */ }
    }
    return { id: null };
  }
  if (data.type === 'status' && !data.id) {
    const current = catalogue.packages.find(entry => entry.id === migrationId);
    const recovery = catalogue.packages.find(entry => entry.id === recoveryId);
    if (!current || !recovery || current.id !== 'dungeon-' + release.migrationVersion
      || current.id === recovery.id || current.version !== release.migrationVersion) {
      return { state: 'error', detail: 'The migration and recovery packages are missing or ambiguous.' };
    }
    const currentManifest = await loadManifest(current);
    if (currentManifest.provenance?.kind !== 'launcher-native release'
      || currentManifest.provenance?.sourceVersion !== release.migrationVersion || currentManifest.version !== release.migrationVersion) {
      return { state: 'error', detail: 'The intended native package identity is missing or inconsistent.' };
    }
    const recoveryManifest = await loadManifest(recovery);
    if (recovery.id !== 'dungeon-0.1.19-launcher-r04'
      || recoveryManifest.version !== '0.1.19+launcher.r04'
      || recoveryManifest.provenance?.kind !== 'adapted deployed release'
      || recoveryManifest.provenance?.sourceVersion !== '0.1.19'
      || recoveryManifest.provenance?.sourceDeploymentCommit !== '4b9296c14cbd60aed0f4b6c65c39bb1a00c4b40c'
      || !/^[a-f0-9]{64}$/.test(recoveryManifest.provenance?.sourceWorkerKey || '')
      || !/^[a-f0-9]{64}$/.test(recoveryManifest.provenance?.adaptationSha256 || '')
      || !/^[a-f0-9]{64}$/.test(recoveryManifest.provenance?.adaptationFilesSha256 || '')) {
      return { state: 'error', detail: 'The deployed 0.1.19 recovery provenance is invalid.' };
    }
    const currentResult = await prepare(current, source?.id, 'migration-current:' + source?.id);
    const recoveryResult = await prepare(recovery, source?.id, 'migration-recovery:' + source?.id);
    return currentResult.ready && recoveryResult.ready
      ? { state: 'ready', version: release.launcherVersion, key: release.key }
      : { state: 'error', detail: 'The migration and verified recovery packages are not both ready.' };
  }
  const item = catalogue.packages.find(entry => entry.id === data.id);
  if (!item) return { ready: false, detail: 'Unknown release identity.' };
  const manifest = await loadManifest(item);
  if (data.type === 'manifest') return manifest;
  if (data.type === 'has') return { ready: await hasPackage(item, manifest), sha256: item.sha256 };
  if (data.type === 'prepare') return await prepare(item, source?.id, data.attemptId);
  if (data.type === 'status') return {
    id: item.id, ready: await hasPackage(item, manifest), version: item.version, sha256: item.sha256,
    saveFormat: manifest.saveFormat, compatibleSaveFormats: manifest.compatibleSaveFormats,
    provenance: manifest.provenance,
  };
  return { state: 'error', detail: 'Unsupported worker request.' };
}

function packageFile(url) {
  const prefix = scope.pathname + 'releases/';
  if (!url.pathname.startsWith(prefix)) return null;
  const parts = url.pathname.slice(prefix.length).split('/');
  if (parts.length < 2 || !/^[a-z0-9][a-z0-9._+-]{0,79}$/.test(parts[0])) return null;
  return { id: parts[0], path: parts.slice(1).join('/') };
}

self.addEventListener('install', event => event.waitUntil(installRoot()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (url.pathname === new URL(catalogueURL).pathname && !url.search) {
    event.respondWith((async () => {
      try { await loadCatalogue(); } catch { /* retain the last verified same-origin catalogue */ }
      const cache = await caches.open(rootCache);
      return (await cache.match(catalogueURL)) || new Response('The release catalogue is unavailable.', { status: 503 });
    })());
    return;
  }
  const rootFile = rootFiles.get(url.href);
  if (rootFile || event.request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html')) {
    event.respondWith((async () => {
      const cleanURL = new URL(url.href); cleanURL.search = ''; cleanURL.hash = '';
      const target = rootFile ? cleanURL.href : new URL('index.html', scope).href;
      const file = rootFile || rootFiles.get(target);
      if (!file) return new Response('The verified launcher inventory is incomplete.', { status: 503 });
      try { return await readRootFile(target, file); }
      catch { return new Response('The launcher file could not be repaired. Reconnect and reload Dungeon.', { status: 503 }); }
    })());
    return;
  }
  const pkg = packageFile(url);
  if (!pkg || !safePath(pkg.path)) return;
  if (event.request.mode === 'navigate' && pkg.path === 'index.html') {
    const params = url.searchParams;
    const launcher = new URL(params.get('launcher') || '', url);
    if (params.get('online') === '1' && params.get('package') === pkg.id && launcher.href === scope.href
      && [...params.keys()].sort().join(',') === 'launcher,online,package') {
      event.respondWith(fetch(url.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'error' }));
      return;
    }
  }
  event.respondWith((async () => {
    try {
      const catalogue = await loadCatalogue();
      const item = catalogue.packages.find(entry => entry.id === pkg.id);
      if (!item) throw new Error('Unknown package.');
      const manifest = await loadManifest(item);
      const isEntryNavigation = event.request.mode === 'navigate' && pkg.path === manifest.entry;
      if (url.search || url.hash) {
        const params = url.searchParams;
        if (isEntryNavigation && params.get('package') === item.id && params.get('launcher') === scope.href
          && params.get('online') === '1' && [...params.keys()].sort().join(',') === 'launcher,online,package') {
          // Online-only startup verifies the catalogue and every package file in package-bootstrap.js.
          // Let that navigation reach the network; this worker may only serve verified cached bytes.
          return fetch(event.request);
        }
        const launcher = new URL(params.get('launcher') || '', url);
        if (!isEntryNavigation || params.get('package') !== item.id || launcher.href !== scope.href
          || [...params.keys()].sort().join(',') !== 'launcher,package') throw new Error('Package navigation context rejected.');
      }
      const canonicalURL = new URL('releases/' + item.id + '/' + pkg.path, scope).href;
      if (pkg.path === 'release.json' && item.manifest === 'releases/' + item.id + '/release.json') {
        const cache = await caches.open(cacheFor(item.id, item.sha256));
        const response = await cache.match(canonicalURL);
        if (response) return response;
      }
      const file = manifest.files.find(entry => entry.path === pkg.path);
      if (!file || !await hasPackage(item, manifest)) throw new Error('Package is not verified locally.');
      const cache = await caches.open(cacheFor(item.id, item.sha256));
      return (await cache.match(isEntryNavigation ? canonicalURL : url.href)) || new Response('Verified package file unavailable.', { status: 503 });
    } catch {
      return new Response('This release is not ready. Return to the launcher and retry.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
self.addEventListener('message', event => {
  const port = event.ports[0];
  if (!port || !event.source?.url) return;
  const source = new URL(event.source.url);
  const rootClient = source.origin === scope.origin && source.pathname.startsWith(scope.pathname)
    && [scope.pathname, scope.pathname + 'index.html'].includes(source.pathname);
  const gameClient = source.origin === scope.origin && Boolean(packageFile(source));
  if (!rootClient && !gameClient || event.data?.type === 'activate' && !rootClient) return;
  event.waitUntil(message(event.data || {}, event.source).then(result => port.postMessage(result), error => port.postMessage({ ready: false, state: 'error', detail: error.message || 'Release verification failed.' })));
});
