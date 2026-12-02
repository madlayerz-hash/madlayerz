'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type State = 'cargando' | 'sin-soporte' | 'sin-configurar' | 'bloqueado' | 'inactivo' | 'activo';

function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function registerWorker() {
  return navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin/' });
}

/**
 * Registra el service worker de la app de pedidos y suscribe este teléfono a
 * las notificaciones. Va arriba de la lista de pedidos.
 */
export function PushSetup({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<State>('cargando');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function check() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        setState('sin-soporte');
        return;
      }
      // Se registra siempre: hace instalable la app aunque no haya notificaciones.
      const registration = await registerWorker().catch(() => null);
      if (!publicKey) {
        setState('sin-configurar');
        return;
      }
      if (Notification.permission === 'denied') {
        setState('bloqueado');
        return;
      }
      const subscription = await registration?.pushManager.getSubscription();
      setState(subscription ? 'activo' : 'inactivo');
    }
    check();
  }, [publicKey]);

  async function enable() {
    if (!publicKey) return;
    setBusy(true);
    setMessage('');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'bloqueado' : 'inactivo');
        return;
      }
      const registration = await registerWorker();
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64ToUint8Array(publicKey),
        }));

      const response = await fetch('/api/admin/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error ?? 'Error al guardar');
      setState('activo');
      setMessage('Listo: este teléfono recibirá los avisos de pedidos.');
    } catch (error) {
      setMessage(`No se pudieron activar: ${(error as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setMessage('');
    const response = await fetch('/api/admin/push/test', { method: 'POST' }).catch(() => null);
    const payload = await response?.json().catch(() => ({}));
    setMessage(
      response?.ok
        ? `Notificación de prueba enviada a ${payload.sent} dispositivo(s).`
        : (payload?.error ?? 'No se pudo enviar la prueba.')
    );
    setBusy(false);
  }

  if (state === 'cargando') return null;

  return (
    <section className="glass-surface mb-5 flex flex-col gap-2 rounded-2xl p-4 text-sm">
      {state === 'sin-soporte' && <p>Este navegador no admite notificaciones. Usa Chrome en Android.</p>}
      {state === 'sin-configurar' && (
        <p>
          Las notificaciones aún no están configuradas correctamente.{' '}
          <Link href="/admin/pedidos/notificaciones" className="font-semibold underline">
            Ver cómo activarlas
          </Link>
        </p>
      )}
      {state === 'bloqueado' && (
        <p>
          Bloqueaste las notificaciones de este sitio. Actívalas en Chrome: candado de la barra de direcciones →
          Permisos → Notificaciones.
        </p>
      )}
      {state === 'inactivo' && (
        <button
          type="button"
          onClick={enable}
          disabled={busy}
          className="rounded-full bg-brand px-4 py-3 font-semibold text-white disabled:opacity-60"
        >
          🔔 Activar notificaciones en este teléfono
        </button>
      )}
      {state === 'activo' && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>🔔 Notificaciones activas en este teléfono</span>
          <button type="button" onClick={test} disabled={busy} className="underline underline-offset-2">
            Enviar prueba
          </button>
        </div>
      )}
      {message && <p className="opacity-85">{message}</p>}
    </section>
  );
}
