// Service worker de l'appli Eureden : reçoit et affiche les notifications
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { titre: 'Eureden', texte: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titre || 'Eureden', {
    body: d.texte || '',
    icon: 'icone-192.png',
    badge: 'icone-192.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    vibrate: [200, 100, 200],
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(liste => {
    for (const c of liste) {
      if ('focus' in c) { c.postMessage({ ouvrir: url.split('#')[1] || '' }); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
