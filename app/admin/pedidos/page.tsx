import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server-client';
import { fetchAdminOrders, type AdminOrder } from '@/lib/orders/admin-orders';
import { isOpenStage, stageInfo } from '@/lib/orders/stages';
import { formatClp } from '@/lib/site';
import { PushSetup } from '@/components/admin/orders/PushSetup';
import { checkVapidKeys } from '@/lib/push/vapid-check';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { key: 'abiertos', label: 'En curso' },
  { key: 'cerrados', label: 'Entregados' },
  { key: 'todos', label: 'Todos' },
] as const;

function relativeDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('es-CL', {
    timeZone: 'America/Santiago',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default async function AdminPedidosPage({ searchParams }: { searchParams: { ver?: string } }) {
  const filter = FILTERS.some((f) => f.key === searchParams.ver) ? searchParams.ver! : 'abiertos';

  let orders: AdminOrder[] = [];
  let loadError = '';
  try {
    orders = await fetchAdminOrders(await createServerSupabaseClient());
  } catch (error) {
    const message = (error as Error).message ?? '';
    loadError = message.includes('stage')
      ? 'Falta ejecutar la migración 0012 en Supabase (SQL Editor).'
      : `No se pudieron cargar los pedidos: ${message}`;
  }

  const open = orders.filter((o) => isOpenStage(o.stage));
  const visible =
    filter === 'abiertos' ? open : filter === 'cerrados' ? orders.filter((o) => !isOpenStage(o.stage)) : orders;

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--heading)' }}>
          Pedidos
        </h1>
        <span className="text-sm opacity-75">{open.length} en curso</span>
      </div>

      {/* Con claves mal configuradas no se ofrece activar: se manda a la página de ayuda. */}
      <PushSetup
        publicKey={
          checkVapidKeys(process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY) === null
            ? process.env.VAPID_PUBLIC_KEY!.trim()
            : null
        }
      />

      <nav className="mb-4 flex gap-2 text-sm">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/pedidos?ver=${f.key}`}
            className={`rounded-full px-4 py-2 font-semibold ${f.key === filter ? 'bg-brand text-white' : 'glass-surface'}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {loadError && <p className="text-red-500">{loadError}</p>}
      {!loadError && visible.length === 0 && <p className="opacity-70">No hay pedidos aquí.</p>}

      <ul className="flex flex-col gap-3">
        {visible.map((order) => {
          const stage = stageInfo(order.stage);
          const units = order.items.reduce((sum, i) => sum + i.quantity, 0);
          return (
            <li key={order.id}>
              <Link href={`/admin/pedidos/${order.id}`} className="glass-card flex flex-col gap-1 p-4">
                <span className="flex items-center justify-between gap-2">
                  <strong className="text-base">{order.customerName}</strong>
                  <span className="rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold">
                    {stage.emoji} {stage.label}
                  </span>
                </span>
                <span className="text-sm opacity-80">
                  {order.items
                    .map((i) => `${i.quantity}× ${i.name}${i.variantName ? ` (${i.variantName})` : ''}`)
                    .join(', ')}
                </span>
                <span className="text-xs opacity-65">
                  {relativeDate(order.createdAt)} · {units} pieza(s) · {formatClp(order.totalClp)} ·{' '}
                  {order.deliveryMethod === 'retiro' ? 'Retiro' : 'Despacho'}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
