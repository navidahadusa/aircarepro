/* Aircare CRM service worker: shows push alerts (customer opened an estimate, paid, booked...) and opens the right page on tap. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Aircare CRM', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Aircare CRM', {
    body: d.body || '',
    icon: '/crm/apple-touch-icon.png',
    badge: '/crm/apple-touch-icon.png',
    tag: d.tag || undefined,
    data: { url: d.url || '/crm/#/today' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/crm/#/today';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.includes('/crm/')) { await w.focus(); try { await w.navigate(url); } catch { w.postMessage({ open: url }); } return; }
    }
    await self.clients.openWindow(url);
  })());
});
