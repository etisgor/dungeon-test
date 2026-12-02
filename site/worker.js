const release = {"version":"0.1.20","key":"fd5eda2768b9a6e376f0a0bb144d3b45a9fb0cc9f4ce69852ccc17a1cb784af7","files":[{"path":"assets/index-B0W9PSUQ.js","size":9824,"sha256":"78e783d0e06258c6b3f94cc27c12ac6b70c6f444f2acb2f4f2655e792acc1d42"},{"path":"assets/index-BTTLRzEO.css","size":2475,"sha256":"c170d2aa6dfbb79455242db1415acfe97e464f58cc75eb7fcdb84a99afc53640"},{"path":"assets/index-DTSfoVsy.js","size":1294979,"sha256":"0cf9001eb46b310047e63787bba16e9376ca8104da30b4a596812ee96c340f79"},{"path":"assets/index-DnAQUmeP.css","size":21901,"sha256":"55e9e027c418effb69d7c6650a4b2d8f3a71972c77831f069652728ff48631f5"},{"path":"catalogue.json","size":635,"sha256":"0a73ca051538df8fa4c0562cc73b88dca971edd148a4031ea4b240200994a60d"},{"path":"icons/dungeon-192.png","size":2846,"sha256":"eadb3fb3306fa978d7632d3859025510149f2fcc217e65ae78fec604bbfd1d7b"},{"path":"icons/dungeon-512.png","size":5663,"sha256":"4aacac45d4df3f46c6f0e8c70a2a78ff05cded094a9a04e272c0bcbc70468a57"},{"path":"icons/dungeon-maskable-512.png","size":5663,"sha256":"4aacac45d4df3f46c6f0e8c70a2a78ff05cded094a9a04e272c0bcbc70468a57"},{"path":"index.html","size":1838,"sha256":"4d7467eaca1ccc89b1d1cbb4f88e926caa5d82504613e6473b92cc1804d01231"},{"path":"manifest.webmanifest","size":582,"sha256":"f301d69899f0f662ee30c34f474e07506e55f0b8429cea21b4f69c65c13c44a1"}],"migrationId":"dungeon-0.1.20"};
const scope = new URL(self.registration.scope);
const rootFiles = new Map(release.files.map(file => [new URL(file.path, scope).href, file]));
const rootCache = 'dungeon-launcher:' + release.key;
const packagePrefix = 'dungeon-package:';
const catalogueURL = new URL('catalogue.json', scope).href;
const markerURL = new URL('.dungeon-ready', scope).href;
const migrationId = release.migrationId;
const inflight = new Map();
const maxPackageBytes = 250 * 1024 * 1024;
let catalogueSnapshot;
let lastCatalogueCheck = 0;

const safePath = value => typeof value === 'string' && value.length < 240 && !value.startsWith('/')
  && !value.includes('\\') && !value.includes(':') && !value.includes('%') && value.split('/').every(part => part && part !== '.' && part !== '..');
const digest = async bytes => {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map(value => value.toString(16).padStart(2, '0')).join('');
};
const cacheFor = (id, manifestHash) => packagePrefix + id + ':' + manifestHash;

async function verifiedFetch(url, file, shared) {
  const target = new URL(url);
  if (target.origin !== scope.origin || !target.pathname.startsWith(scope.pathname)) throw new Error('Cross-origin package path rejected.');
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
    return new Response(bytes, { status: 200, headers: response.headers });
  } finally { clearTimeout(timeout); shared?.removeEventListener('abort', abort); }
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

async function loadCatalogue(force = false) {
  if (!force && catalogueSnapshot && Date.now() - lastCatalogueCheck < 60000) return catalogueSnapshot;
  const cache = await caches.open(rootCache);
  let response;
  try {
    response = await fetch(catalogueURL, { cache: 'no-cache', credentials: 'same-origin', redirect: 'error' });
    if (!response.ok || response.url && new URL(response.url).origin !== scope.origin) throw new Error('Catalogue request failed.');
  } catch (error) {
    const cached = await cache.match(catalogueURL);
    if (!cached) throw error;
    response = cached;
  }
  const bytes = await response.clone().arrayBuffer();
  const value = JSON.parse(new TextDecoder().decode(bytes));
  if (!value || value.schema !== 1 || !Array.isArray(value.packages) || value.packages.length < 1 || value.packages.length > 100) {
    throw new Error('Catalogue schema rejected.');
  }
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
  // The network is authenticated by the existing same-origin HTTPS publication. Do not call these hashes signatures.
  if (response.type !== 'opaque') await cache.put(catalogueURL, new Response(bytes, { headers: { 'Content-Type': 'application/json' } }));
  catalogueSnapshot = value;
  lastCatalogueCheck = Date.now();
  return value;
}

async function loadManifest(item) {
  const url = new URL(item.manifest, scope);
  let response;
  try {
    response = await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'error' });
    if (!response.ok || new URL(response.url || url.href).origin !== scope.origin) throw new Error('Release manifest could not be fetched.');
  } catch (error) {
    response = await (await caches.open(cacheFor(item.id, item.sha256))).match(url.href);
    if (!response) throw error;
  }
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== item.manifestSize || await digest(bytes) !== item.sha256) throw new Error('Release manifest integrity failed.');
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
  if (marker?.headers.get('X-Dungeon-Package') !== item.sha256) return false;
  for (const file of manifest.files) {
    const url = new URL('releases/' + item.id + '/' + file.path, scope).href;
    const response = await cache.match(url);
    if (!response) return false;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength !== file.size || await digest(bytes) !== file.sha256) return false;
  }
  return true;
}

async function prepare(item, clientId = 'migration') {
  const manifest = await loadManifest(item);
  if (await hasPackage(item, manifest)) return { ready: true, sha256: item.sha256 };
  if (inflight.has(item.id)) {
    const job = inflight.get(item.id);
    job.clients.add(clientId);
    return job.promise;
  }
  const controller = new AbortController();
  const jobState = { controller, clients: new Set([clientId]), cancelled: new Set(), promise: null };
  const prepareTimeout = setTimeout(() => controller.abort(), 120000);
  const job = (async () => {
    const cacheName = cacheFor(item.id, item.sha256);
    const cache = await caches.open(cacheName);
    const marker = new URL('.ready', scope).href;
    await cache.delete(marker);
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
      return { ready: true, sha256: item.sha256 };
    } catch (error) {
      throw error;
    }
  })();
  jobState.promise = job;
  inflight.set(item.id, jobState);
  try { return await job; } finally { clearTimeout(prepareTimeout); if (inflight.get(item.id) === jobState) inflight.delete(item.id); }
}

async function message(data, source) {
  if (data.type === 'activate') {
    if (data.version !== release.version || data.key !== release.key || !await rootComplete()) return { state: 'blocked', detail: 'The launcher release changed or is incomplete.' };
    await self.skipWaiting();
    return { state: 'activating' };
  }
  if (!await rootComplete()) return { state: 'error', detail: 'The verified launcher copy is incomplete.' };
  if (data.type === 'upgrade-status') return { state: 'ready', version: release.version, key: release.key };
  const catalogue = await loadCatalogue(data.type === 'refresh');
  if (data.type === 'catalogue' || data.type === 'refresh') {
    for (const item of catalogue.packages) await loadManifest(item);
    return catalogue;
  }
  if (data.type === 'cancel') {
    const job = inflight.get(data.id);
    if (!job || !job.clients.has(source?.id)) return { cancelled: false };
    job.cancelled.add(source.id);
    if ([...job.clients].every(id => job.cancelled.has(id))) job.controller.abort();
    return { cancelled: true };
  }
  if (data.type === 'status' && !data.id) {
    const item = catalogue.packages.find(entry => entry.id === migrationId);
    if (!item) return { state: 'error', detail: 'The migration package is missing.' };
    const result = await prepare(item, source?.id);
    return result.ready ? { state: 'ready', version: release.version, key: release.key } : { state: 'error' };
  }
  const item = catalogue.packages.find(entry => entry.id === data.id);
  if (!item) return { ready: false, detail: 'Unknown release identity.' };
  const manifest = await loadManifest(item);
  if (data.type === 'has') return { ready: await hasPackage(item, manifest), sha256: item.sha256 };
  if (data.type === 'prepare') return await prepare(item, source?.id);
  if (data.type === 'status') return {
    ready: await hasPackage(item, manifest), version: item.version, sha256: item.sha256,
    saveFormat: manifest.saveFormat, compatibleSaveFormats: manifest.compatibleSaveFormats,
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
      const cache = await caches.open(rootCache);
      const cleanURL = new URL(url.href); cleanURL.search = ''; cleanURL.hash = '';
      const response = await cache.match(rootFile ? cleanURL.href : new URL('index.html', scope).href);
      if (response) return response;
      return new Response('The verified launcher copy is unavailable. Reconnect to Dungeon.', { status: 503 });
    })());
    return;
  }
  const pkg = packageFile(url);
  if (!pkg || !safePath(pkg.path)) return;
  event.respondWith((async () => {
    try {
      const catalogue = await loadCatalogue();
      const item = catalogue.packages.find(entry => entry.id === pkg.id);
      if (!item) throw new Error('Unknown package.');
      const manifest = await loadManifest(item);
      if (pkg.path === 'release.json' && item.manifest === 'releases/' + item.id + '/release.json') {
        const cache = await caches.open(cacheFor(item.id, item.sha256));
        const response = await cache.match(url.href);
        if (response) return response;
      }
      const file = manifest.files.find(entry => entry.path === pkg.path);
      if (!file || !await hasPackage(item, manifest)) throw new Error('Package is not verified locally.');
      const cache = await caches.open(cacheFor(item.id, item.sha256));
      return (await cache.match(url.href)) || new Response('Verified package file unavailable.', { status: 503 });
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
