import type { CartItem } from '@/lib/cart/cart-store';
import type { DeliveryInput, ShippingInfoInput } from '@/lib/validation/checkout-schema';
import { REGION_LABELS } from '@/lib/shipping/shipping-cost';
import { PLACEHOLDER_IMAGE, SITE_URL, formatClp, whatsappUrl } from '@/lib/site';

export interface WhatsappOrder {
  items: (Pick<CartItem, 'name' | 'variantName' | 'quantity' | 'unitPriceClp'> & { imageUrl?: string })[];
  contact: ShippingInfoInput;
  delivery: DeliveryInput;
  shippingCostClp: number;
}

/**
 * El enlace wa.me sólo admite texto, así que la foto va como enlace: WhatsApp
 * muestra la vista previa del primero y los demás se abren con un toque.
 * Las rutas del sitio (/products/...) se vuelven absolutas; el placeholder se omite.
 */
function photoUrl(imageUrl?: string): string | null {
  if (!imageUrl || imageUrl === PLACEHOLDER_IMAGE) return null;
  if (/^https?:\/\//.test(imageUrl)) return imageUrl;
  return `${SITE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
}

/**
 * Arma el mensaje de pedido que el cliente envía por WhatsApp mientras los
 * pagos en línea no están habilitados. Usa el formato de WhatsApp (*negrita*).
 */
export function buildWhatsappOrderMessage({ items, contact, delivery, shippingCostClp }: WhatsappOrder): string {
  const subtotal = items.reduce((sum, i) => sum + i.unitPriceClp * i.quantity, 0);

  const productLines = items.flatMap((i) => {
    const color = i.variantName ? ` (${i.variantName})` : '';
    const line = `• ${i.quantity} × ${i.name}${color}: ${formatClp(i.unitPriceClp * i.quantity)}`;
    const photo = photoUrl(i.imageUrl);
    return photo ? [line, `  Foto: ${photo}`] : [line];
  });

  const deliveryLines =
    delivery.method === 'retiro'
      ? ['Retiro en punto físico']
      : ['Despacho a domicilio', `Región: ${REGION_LABELS[delivery.region]}`, `Dirección: ${delivery.address}`];

  return [
    'Hola MadLayerz, quiero hacer este pedido:',
    '',
    '*Productos*',
    ...productLines,
    '',
    `Subtotal: ${formatClp(subtotal)}`,
    `Envío: ${formatClp(shippingCostClp)}`,
    `*Total: ${formatClp(subtotal + shippingCostClp)}*`,
    '',
    '*Datos de contacto*',
    `Nombre: ${contact.name}`,
    `Email: ${contact.email}`,
    `Teléfono: ${contact.phone}`,
    '',
    '*Entrega*',
    ...deliveryLines,
  ].join('\n');
}

export function whatsappOrderUrl(order: WhatsappOrder): string {
  return whatsappUrl(buildWhatsappOrderMessage(order));
}
