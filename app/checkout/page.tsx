'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/lib/cart/cart-store';
import { createBrowserSupabaseClient } from '@/lib/supabase/browser-client';
import { fetchAddresses, type Address } from '@/lib/supabase/queries';
import type { ShippingInfoInput, DeliveryInput, PaymentMethodInput } from '@/lib/validation/checkout-schema';
import { SITE_IN_DEVELOPMENT, formatClp } from '@/lib/site';
import { whatsappOrderUrl } from '@/lib/checkout/whatsapp-order';
import { ShippingStep } from '@/components/checkout/ShippingStep';
import { DeliveryStep } from '@/components/checkout/DeliveryStep';
import { PaymentStep } from '@/components/checkout/PaymentStep';
import { ConfirmationScreen } from '@/components/checkout/ConfirmationScreen';
import { WhatsappOrderStep } from '@/components/checkout/WhatsappOrderStep';

type Step = 'shipping' | 'delivery' | 'payment' | 'whatsapp' | 'done';

// Mientras el sitio está en desarrollo no hay pago en línea: el último paso
// envía el pedido por WhatsApp en vez de pasar a Mercado Pago.
const STEP_LABELS: { key: Step; label: string }[] = [
  { key: 'shipping', label: 'Datos' },
  { key: 'delivery', label: 'Entrega' },
  SITE_IN_DEVELOPMENT ? { key: 'whatsapp', label: 'WhatsApp' } : { key: 'payment', label: 'Pago' },
];

export default function CheckoutPage() {
  const [step, setStep] = useState<Step>('shipping');
  const [shipping, setShipping] = useState<ShippingInfoInput | null>(null);
  const [delivery, setDelivery] = useState<{ data: DeliveryInput; cost: number } | null>(null);
  const [order, setOrder] = useState<{ id: string; totalClp: number } | null>(null);
  const [initialValues, setInitialValues] = useState<{ name: string; email: string } | undefined>();
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [submitting, setSubmitting] = useState(false);
  // Si el pedido ya se registró y lo que falló fue Mercado Pago, el reintento
  // reutiliza ese pedido en vez de crear uno duplicado.
  const [placedOrder, setPlacedOrder] = useState<{ id: string; totalClp: number } | null>(null);
  const [error, setError] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  // Evita registrar dos veces el mismo pedido si el cliente vuelve y reenvía.
  const savedWhatsappOrder = useRef<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const items = useCartStore((state) => state.items);
  const subtotalClp = useCartStore((state) => state.subtotalClp());
  const clear = useCartStore((state) => state.clear);

  // The cart is restored from localStorage after hydration; without this the
  // page would flash "tu carrito está vacío" on every load.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const client = createBrowserSupabaseClient();

    async function loadSessionData() {
      try {
        const { data } = await client.auth.getSession();
        const user = data.session?.user;
        if (!user) return;

        setInitialValues({ name: (user.user_metadata?.name as string) ?? '', email: user.email ?? '' });
        const addresses = await fetchAddresses(client, user.id);
        setSavedAddresses(addresses);
      } catch {
        // No session — guest checkout proceeds with empty defaults.
      }
    }

    loadSessionData();
  }, []);

  async function handlePaymentConfirm(paymentMethod: PaymentMethodInput) {
    if (!shipping || !delivery || submitting) return;

    setSubmitting(true);
    setError('');
    let redirecting = false;

    try {
      let current = placedOrder;

      if (!current) {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: shipping.name,
            customerEmail: shipping.email,
            customerPhone: shipping.phone,
            deliveryMethod: delivery.data.method,
            region: delivery.data.method === 'domicilio' ? delivery.data.region : undefined,
            address: delivery.data.method === 'domicilio' ? delivery.data.address : undefined,
            paymentMethod,
            items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, variantName: i.variantName })),
          }),
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.orderId) {
          // The cart is deliberately NOT cleared here: the customer keeps what
          // they picked and can retry.
          setError(result.error ?? 'No pudimos registrar tu pedido. Inténtalo de nuevo.');
          return;
        }

        current = { id: result.orderId, totalClp: result.totalClp ?? subtotalClp + delivery.cost };
        setPlacedOrder(current);
      }

      if (paymentMethod === 'mercadopago') {
        const response = await fetch('/api/payments/mercadopago/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: current.id }),
        });
        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.url) {
          setError(result.error ?? 'No pudimos conectar con Mercado Pago. Inténtalo de nuevo.');
          return;
        }

        // El carrito NO se vacía aquí: se vacía en /checkout/resultado recién
        // cuando el pago está confirmado.
        redirecting = true;
        window.location.href = result.url;
        return;
      }

      setOrder(current);
      clear();
      setStep('done');
    } catch {
      setError('No pudimos conectarnos. Revisa tu conexión e inténtalo otra vez.');
    } finally {
      // Mientras el navegador sale hacia Mercado Pago el botón queda bloqueado.
      if (!redirecting) setSubmitting(false);
    }
  }

  function handleDeliveryContinue(data: DeliveryInput, cost: number) {
    setDelivery({ data, cost });

    if (!SITE_IN_DEVELOPMENT || !shipping) {
      setStep('payment');
      return;
    }

    saveWhatsappOrder(shipping, data);

    const url = whatsappOrderUrl({ items, contact: shipping, delivery: data, shippingCostClp: cost });
    setWhatsappLink(url);
    setStep('whatsapp');
    // Se abre dentro del clic de "Continuar" para que el navegador no lo bloquee.
    // Si igual lo bloquea, el paso siguiente muestra el botón para abrirlo a mano.
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  /**
   * Registra el pedido en la base de datos para que aparezca en la app de
   * pedidos y llegue la notificación. No se espera la respuesta: WhatsApp tiene
   * que abrirse dentro del mismo clic, y si el registro falla el cliente igual
   * envía su pedido por WhatsApp. `keepalive` deja terminar la petición aunque
   * el navegador cambie de pestaña.
   */
  function saveWhatsappOrder(contact: ShippingInfoInput, data: DeliveryInput) {
    const body = JSON.stringify({
      customerName: contact.name,
      customerEmail: contact.email,
      customerPhone: contact.phone,
      deliveryMethod: data.method,
      region: data.method === 'domicilio' ? data.region : undefined,
      address: data.method === 'domicilio' ? data.address : undefined,
      paymentMethod: 'whatsapp',
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, variantName: i.variantName })),
    });

    if (savedWhatsappOrder.current === body) return;
    savedWhatsappOrder.current = body;

    fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then((response) => {
        if (!response.ok) savedWhatsappOrder.current = null;
      })
      .catch(() => {
        savedWhatsappOrder.current = null;
      });
  }

  const totalClp = subtotalClp + (delivery?.cost ?? 0);

  if (mounted && items.length === 0 && step !== 'done') {
    return (
      <main className="mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="mb-3 text-2xl font-bold" style={{ color: 'var(--heading)' }}>
          Tu carrito está vacío
        </h1>
        <p className="mb-6 opacity-80">Agrega algo del catálogo para continuar con la compra.</p>
        <Link href="/catalogo" className="rounded-full bg-brand px-6 py-3 font-semibold text-white">
          Ver catálogo
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold" style={{ color: 'var(--heading)' }}>
        Checkout
      </h1>

      {step !== 'done' && (
        <>
          <ol className="mb-6 flex gap-2 text-sm">
            {STEP_LABELS.map((s, index) => {
              const currentIndex = STEP_LABELS.findIndex((x) => x.key === step);
              const state = index < currentIndex ? 'hecho' : index === currentIndex ? 'actual' : 'pendiente';
              return (
                <li
                  key={s.key}
                  aria-current={state === 'actual' ? 'step' : undefined}
                  className={`flex-1 rounded-full px-3 py-1 text-center ${
                    state === 'pendiente' ? 'opacity-50' : ''
                  } ${state === 'actual' ? 'bg-brand font-semibold text-white' : 'glass-surface'}`}
                >
                  {index + 1}. {s.label}
                </li>
              );
            })}
          </ol>

          <div className="glass-surface mb-6 flex items-center justify-between rounded-2xl px-4 py-3 text-sm">
            <span>
              {items.reduce((sum, i) => sum + i.quantity, 0)} artículo(s)
              {delivery ? ` · despacho ${formatClp(delivery.cost)}` : ''}
            </span>
            <strong>{formatClp(totalClp)}</strong>
          </div>
        </>
      )}

      {step === 'shipping' && (
        <ShippingStep initialValues={initialValues} onContinue={(data) => { setShipping(data); setStep('delivery'); }} />
      )}
      {step === 'delivery' && (
        <DeliveryStep savedAddresses={savedAddresses} onContinue={handleDeliveryContinue} />
      )}
      {step === 'payment' && (
        <PaymentStep onConfirm={handlePaymentConfirm} totalClp={totalClp} submitting={submitting} error={error} />
      )}
      {step === 'whatsapp' && <WhatsappOrderStep url={whatsappLink} />}
      {step === 'done' && order && <ConfirmationScreen orderId={order.id} totalClp={order.totalClp} />}
    </main>
  );
}
