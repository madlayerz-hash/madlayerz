import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server-client';
import { requireAdmin } from '@/lib/auth/require-admin';
import { isStage, stageInfo } from '@/lib/orders/stages';

const VALID_STATUSES = ['pendiente_pago', 'pagado', 'enviado', 'entregado', 'cancelado'];

/**
 * Actualiza un pedido. Acepta `status` (estado de pago/envío) y/o `stage`
 * (fase de producción). Lo usan el panel y los botones de las notificaciones.
 */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const client = await createServerSupabaseClient();

  const body = await request.json().catch(() => ({}));
  const update: Record<string, string> = {};

  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
    }
    update.status = body.status;
  }

  if (body.stage !== undefined) {
    if (!isStage(body.stage)) {
      return NextResponse.json({ error: 'Fase inválida' }, { status: 400 });
    }
    update.stage = body.stage;
    update.stage_updated_at = new Date().toISOString();
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 });
  }

  const { data, error } = await client
    .from('orders')
    .update(update)
    .eq('id', params.id)
    .select('id, customer_name, stage')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });

  return NextResponse.json({
    ok: true,
    customerName: data.customer_name,
    stage: data.stage,
    stageLabel: stageInfo(data.stage).label,
  });
}
