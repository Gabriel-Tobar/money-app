// Recebe as notificações do Money. Não guarda páginas nem dados: o app sempre vem da rede.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* sem conteúdo legível: mostra só o nome */ }
  e.waitUntil(self.registration.showNotification(m.titulo || 'Money', {
    body: m.corpo, icon: '/marca/icone-192.png', badge: '/marca/selo-96.png',
    tag: m.tag, renotify: Boolean(m.tag), data: { url: m.url },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/inicio', self.location.origin);
  if (url.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const [janela] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    try {
      if (janela) return await (await janela.focus()).navigate(url.href);
    } catch { /* o navegador não deixou usar a janela aberta */ }
    return self.clients.openWindow(url.href);
  })());
});
