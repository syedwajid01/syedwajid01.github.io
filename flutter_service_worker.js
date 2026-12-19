// Retires the service worker installed by the old Flutter app that used to be
// served from this domain. Returning visitors' browsers fetch this script on
// their next visit, which clears the stale Flutter caches, unregisters itself
// and reloads open tabs so they show the current site.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('flutter-')).map((key) => caches.delete(key)));
    await self.registration.unregister();
    const windows = await self.clients.matchAll({ type: 'window' });
    windows.forEach((client) => client.navigate(client.url));
  })());
});
