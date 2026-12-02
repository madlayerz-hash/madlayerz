/* Service worker de la app de pedidos de MadLayerz (alcance: /admin/). */

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

// Chrome pide un manejador de fetch para ofrecer «Instalar app».
self.addEventListener('fetch', () => {});

const ICON = '/admin-icon-192.png';
const BADGE = '/admin-badge.png';

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'MadLayerz', body: event.data ? event.data.text() : '' };
  }

  // Android muestra hasta dos botones.
  const actions = [];
  if (data.nextStage) actions.push({ action: 'next', title: `➡️ ${data.nextLabel}` });
  if (data.orderId) actions.push({ action: 'open', title: 'Elegir otra fase' });

  event.waitUntil(
    self.registration.showNotification(data.title || 'MadLayerz', {
      body: data.body || '',
      tag: data.tag,
      renotify: Boolean(data.tag),
      requireInteraction: true,
      icon: ICON,
      badge: BADGE,
      data,
      actions,
    })
  );
});

function openPage(url) {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    for (const client of windows) {
      if (new URL(client.url).pathname.startsWith('/admin') && 'focus' in client) {
        return client.navigate(url).then((c) => (c || client).focus());
      }
    }
    return self.clients.openWindow(url);
  });
}

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {};
  event.notification.close();

  if (event.action === 'next' && data.orderId && data.nextStage) {
    // Avanza la fase sin abrir la app. Si la sesión expiró, abre el pedido.
    event.waitUntil(
      fetch(`/api/admin/orders/${data.orderId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: data.nextStage }),
      })
        .then((response) => {
          if (!response.ok) throw new Error('No se pudo actualizar');
          return response.json();
        })
        .then((result) =>
          self.registration.showNotification(`✅ ${result.customerName}: ${result.stageLabel}`, {
            body: 'Fase actualizada.',
            tag: data.tag,
            icon: ICON,
            badge: BADGE,
            data: { url: data.url },
          })
        )
        .catch(() => openPage(data.url || '/admin/pedidos'))
    );
    return;
  }

  event.waitUntil(openPage(data.url || '/admin/pedidos'));
});
