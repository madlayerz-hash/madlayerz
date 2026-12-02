import { formatClp } from '@/lib/site';
import { nextStage, stageInfo } from '@/lib/orders/stages';
import type { PushPayload } from './send';

export interface OrderSummary {
  id: string;
  customerName: string;
  totalClp: number;
  stage: string;
  itemsText: string;
}

export function shortOrderId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

function withNextStage(order: OrderSummary): Pick<PushPayload, 'nextStage' | 'nextLabel'> {
  const next = nextStage(order.stage);
  return { nextStage: next, nextLabel: next ? stageInfo(next).label : null };
}

export function newOrderNotification(order: OrderSummary): PushPayload {
  return {
    title: `🆕 Nuevo pedido · ${order.customerName}`,
    body: `${order.itemsText} · ${formatClp(order.totalClp)}\n¿En qué fase va?`,
    url: `/admin/pedidos/${order.id}`,
    tag: `pedido-${order.id}`,
    orderId: order.id,
    ...withNextStage(order),
  };
}

export function reminderNotification(order: OrderSummary): PushPayload {
  const current = stageInfo(order.stage);
  return {
    title: `${current.emoji} ¿Cómo va el pedido de ${order.customerName}?`,
    body: `#${shortOrderId(order.id)} · ${order.itemsText}\nFase actual: ${current.label}`,
    url: `/admin/pedidos/${order.id}`,
    tag: `pedido-${order.id}`,
    orderId: order.id,
    ...withNextStage(order),
  };
}

/** «2× Busto Rostro (Verde), 1× Llavero» — corto para caber en la notificación. */
export function itemsSummary(items: { name: string; quantity: number; variantName?: string | null }[]): string {
  const parts = items.map((i) => `${i.quantity}× ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`);
  const text = parts.join(', ');
  return text.length > 90 ? `${text.slice(0, 87)}…` : text;
}
