/** Canonical origin, overridable per environment (preview deploys, local dev). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://madlayerz.cl').replace(/\/$/, '');

export const SITE_NAME = 'MadLayerz';
export const SITE_DESCRIPTION =
  'Llaveros, figuras, maceteros y juguetes impresos en 3D en Chile. Compra online o pide una pieza personalizada.';

/**
 * Interruptor del modo «sitio en desarrollo».
 *
 * Mientras esté activo, todas las páginas muestran el aviso y el botón de pago
 * queda bloqueado: los medios de pago siguen con credenciales de prueba, así
 * que un comprador real no podría completar la compra y quedaría un pedido
 * pendiente que nadie cobró.
 *
 * Para apagarlo cuando los pagos estén en producción: crear la variable
 * NEXT_PUBLIC_SITE_IN_DEVELOPMENT con el valor `false` en Vercel y volver a
 * desplegar. El valor por defecto es «activo» a propósito: si la variable no
 * existe, el aviso se muestra.
 */
export const SITE_IN_DEVELOPMENT = process.env.NEXT_PUBLIC_SITE_IN_DEVELOPMENT !== 'false';

/** Un solo lugar para editar los textos del aviso. */
export const DEV_NOTICE = {
  banner: 'Sitio en desarrollo · los pagos todavía no están habilitados',
  title: 'Los pagos todavía no están habilitados',
  body: 'Esta página sigue en desarrollo y los medios de pago no están operativos, así que por ahora no se pueden completar compras.',
  cta: 'Si quieres encargar una pieza, escríbenos y lo coordinamos por mensaje.',
};

/** Fallback for products whose image is missing or fails to load. */
export const PLACEHOLDER_IMAGE = '/products/placeholder.svg';

export function formatClp(amount: number): string {
  return `$${amount.toLocaleString('es-CL')}`;
}

/** Single place to edit the public contact details. */
export const CONTACT = {
  whatsapp: '+56945506614',
  instagram: 'mad.layerz',
  email: 'madlayerz@gmail.com',
};

/** wa.me needs the number without +, spaces or dashes. */
export const whatsappUrl = (message?: string) =>
  `https://wa.me/${CONTACT.whatsapp.replace(/[^0-9]/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
