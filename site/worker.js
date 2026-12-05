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
      ? { state: 'ready', version: release.version, key: release.key }
      : { state: 'error', detail: 'The migration and verified recovery packages are not both ready.' };
  }
  const item = catalogue.packages.find(entry => entry.id === data.id);
  if (!item) return { ready: false, detail: 'Unknown release identity.' };
  const manifest = await loadManifest(item);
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
