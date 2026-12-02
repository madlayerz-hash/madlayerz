import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server-client';
import { fetchAdminOrder, whatsappNumber } from '@/lib/orders/admin-orders';
import { shortOrderId } from '@/lib/push/order-notifications';
import { REGION_LABELS, type Region } from '@/lib/shipping/shipping-cost';
import { formatClp } from '@/lib/site';
import { StageControl } from '@/components/admin/orders/StageControl';
import { PaymentStatusSelect } from '@/components/admin/orders/PaymentStatusSelect';
import { ModelPanel } from '@/components/admin/orders/ModelPanel';

export const dynamic = 'force-dynamic';

export default async function AdminPedidoPage({ params }: { params: { id: string } }) {
  const order = await fetchAdminOrder(await createServerSupabaseClient(), params.id).catch(() => null);
  if (!order) notFound();

  const wa = whatsappNumber(order.customerPhone);
  const greeting = encodeURIComponent(
    `Hola ${order.customerName}, te escribo de MadLayerz por tu pedido #${shortOrderId(order.id)}.`
  );

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/pedidos" className="text-sm underline underline-offset-2">
        ← Pedidos
      </Link>

      <header>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--heading)' }}>
          {order.customerName}
        </h1>
        <p className="text-sm opacity-75">
          #{shortOrderId(order.id)} ·{' '}
          {new Date(order.createdAt).toLocaleString('es-CL', {
            timeZone: 'America/Santiago',
          })}
          {order.paymentMethod === 'whatsapp' ? ' · por WhatsApp' : ''}
        </p>
      </header>

      <StageControl orderId={order.id} stage={order.stage} />

      <section className="glass-card flex flex-col gap-3 p-5">
        <h2 className="text-lg font-bold" style={{ color: 'var(--heading)' }}>
          Productos
        </h2>
        {order.items.map((item, index) => (
          <div key={index} className="flex flex-col gap-1 border-b border-current/10 pb-3 last:border-0">
            <div className="flex items-center gap-3">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.imageUrl} alt="" className="h-16 w-16 flex-none rounded-xl object-cover" />
              ) : (
                <div className="glass-surface h-16 w-16 flex-none rounded-xl" />
              )}
              <div className="flex-1">
                <p className="font-semibold">
                  {item.quantity}× {item.name}
                </p>
                {item.variantName && <p className="text-sm opacity-80">Color: {item.variantName}</p>}
              </div>
              <span className="text-sm">{formatClp(item.unitPriceClp * item.quantity)}</span>
            </div>
            {item.name !== 'Producto eliminado' && <ModelPanel productId={item.productId} productName={item.name} />}
          </div>
        ))}
        <div className="border-t border-current/10 pt-2 text-sm">
          <p>Subtotal: {formatClp(order.subtotalClp)}</p>
          <p>Envío: {formatClp(order.shippingCostClp)}</p>
          <p className="text-base font-bold">Total: {formatClp(order.totalClp)}</p>
        </div>
      </section>

      <section className="glass-card flex flex-col gap-2 p-5">
        <h2 className="text-lg font-bold" style={{ color: 'var(--heading)' }}>
          Contacto
        </h2>
        <p>{order.customerPhone}</p>
        <p className="break-all text-sm opacity-85">{order.customerEmail}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a
            href={`https://wa.me/${wa}?text=${greeting}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            WhatsApp
          </a>
          <a href={`tel:${order.customerPhone}`} className="glass-surface rounded-full px-4 py-2 text-sm font-semibold">
            Llamar
          </a>
          <a
            href={`mailto:${order.customerEmail}`}
            className="glass-surface rounded-full px-4 py-2 text-sm font-semibold"
          >
            Email
          </a>
        </div>
      </section>

      <section className="glass-card flex flex-col gap-2 p-5">
        <h2 className="text-lg font-bold" style={{ color: 'var(--heading)' }}>
          Entrega
        </h2>
        {order.deliveryMethod === 'retiro' ? (
          <p>Retiro en punto físico</p>
        ) : (
          <>
            <p>Despacho a domicilio</p>
            <p className="text-sm opacity-85">
              {order.address}
              {order.region ? `, ${REGION_LABELS[order.region as Region] ?? order.region}` : ''}
            </p>
            {order.address && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm underline underline-offset-2"
              >
                Ver en el mapa
              </a>
            )}
          </>
        )}
        <div className="pt-2">
          <PaymentStatusSelect orderId={order.id} status={order.status} />
        </div>
      </section>
    </div>
  );
}
