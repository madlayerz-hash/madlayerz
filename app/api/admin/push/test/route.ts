import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';
import { pushIsConfigured, sendPushToAdmins } from '@/lib/push/send';

export async function POST() {
  await requireAdmin();
  if (!pushIsConfigured()) {
    return NextResponse.json({ error: 'Faltan las claves VAPID en Vercel.' }, { status: 503 });
  }

  const result = await sendPushToAdmins({
    title: '🔔 Prueba de MadLayerz',
    body: 'Si ves esto, los avisos de pedidos funcionan.',
    url: '/admin/pedidos',
    tag: 'prueba',
  });

  return NextResponse.json(result);
}
