// Service worker de l'appli Eureden : reçoit et affiche les notifications
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { titre: 'Eureden', texte: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titre || 'Eureden', {
    body: d.texte || '',
    icon: 'icone-192.png',
    badge: 'badge.png',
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

// « Partager → Eureden » depuis une autre appli : on garde ce qui arrive, puis on ouvre l'appli
self.addEventListener('fetch', e => {
  if (e.request.method !== 'POST' || !new URL(e.request.url).pathname.endsWith('/partage')) return;
  e.respondWith((async () => {
    try {
      const f = await e.request.formData(), c = await caches.open('eureden-partage');
      for (const k of await c.keys()) await c.delete(k);
      const fichiers = f.getAll('fichier').filter(x => x && x.size), t = k => String(f.get(k) || '');
      await c.put('infos', new Response(JSON.stringify({ quand: Date.now(), titre: t('titre'), texte: t('texte'), lien: t('lien') })));
      if (fichiers[0]) await c.put('fichier', new Response(fichiers[0], { headers: { 'content-type': fichiers[0].type || 'application/octet-stream' } }));
    } catch (_) {}
    return Response.redirect('./?partage', 303);
  })());
});
