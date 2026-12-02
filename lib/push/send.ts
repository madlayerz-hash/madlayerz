import webpush from 'web-push';
import { createAdminSupabaseClient } from '@/lib/supabase/admin-client';
import { checkVapidKeys } from './vapid-check';

/**
 * Notificaciones push al teléfono del administrador (Web Push con VAPID).
 *
 * Variables en Vercel (se generan en /admin/pedidos/notificaciones):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
 */
export interface PushPayload {
  title: string;
  body: string;
  /** Página que se abre al tocar la notificación. */
  url: string;
  /** Notificaciones con el mismo tag se reemplazan en vez de apilarse. */
  tag?: string;
  orderId?: string;
  /** Fase a la que avanza el botón «Siguiente» de la notificación. */
  nextStage?: string | null;
  nextLabel?: string | null;
}

export function pushIsConfigured(): boolean {
  return checkVapidKeys(process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY) === null;
}

function configure() {
  webpush.setVapidDetails(
    'mailto:madlayerz@gmail.com',
    process.env.VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim()
  );
}

/**
 * Envía la notificación a todos los dispositivos suscritos. Borra las
 * suscripciones que el navegador ya invalidó (404/410). Nunca lanza error:
 * devuelve cuántas se enviaron.
 */
export async function sendPushToAdmins(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!pushIsConfigured()) return { sent: 0, failed: 0 };
  configure();

  const client = createAdminSupabaseClient();
  const { data: subs, error } = await client.from('push_subscriptions').select('id, endpoint, p256dh, auth');
  if (error || !subs) return { sent: 0, failed: 0 };

  let sent = 0;
  let failed = 0;
  const body = JSON.stringify(payload);

  await Promise.all(
    subs.map(async (sub: { id: string; endpoint: string; p256dh: string; auth: string }) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body,
          { TTL: 60 * 60 * 24, urgency: 'high' }
        );
        sent++;
      } catch (err) {
        failed++;
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await client.from('push_subscriptions').delete().eq('id', sub.id);
        }
      }
    })
  );

  return { sent, failed };
}

/** Espera a que la promesa termine, pero no más de `ms`. */
export async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([promise, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), ms))]);
}
