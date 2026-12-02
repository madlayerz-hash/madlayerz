import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin-client';
import { OPEN_STAGES } from '@/lib/orders/stages';
import { fetchAdminOrdersByStage } from '@/lib/orders/admin-orders';
import { pushIsConfigured, sendPushToAdmins } from '@/lib/push/send';
import { itemsSummary, reminderNotification } from '@/lib/push/order-notifications';

export const dynamic = 'force-dynamic';

/**
 * Recordatorio diario: una notificación por cada pedido abierto preguntando en
 * qué fase va. Lo llama el cron de Vercel (vercel.json), que envía
 * `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  if (!pushIsConfigured()) {
    return NextResponse.json({ error: 'Faltan las claves VAPID' }, { status: 503 });
  }

  const orders = await fetchAdminOrdersByStage(createAdminSupabaseClient(), OPEN_STAGES);

  let sent = 0;
  // Los más antiguos primero; tope para no saturar el teléfono.
  for (const order of orders.slice(0, 15).reverse()) {
    const result = await sendPushToAdmins(
      reminderNotification({
        id: order.id,
        customerName: order.customerName,
        totalClp: order.totalClp,
        stage: order.stage,
        itemsText: itemsSummary(order.items),
      })
    );
    sent += result.sent;
  }

  return NextResponse.json({ orders: orders.length, sent });
}
