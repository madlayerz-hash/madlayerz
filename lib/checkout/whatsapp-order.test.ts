import { describe, it, expect } from 'vitest';
import { buildWhatsappOrderMessage, whatsappOrderUrl } from './whatsapp-order';

const contact = { name: 'Ana Pérez', email: 'ana@example.com', phone: '+56912345678' };
const items = [
  { name: 'Busto Rostro', variantName: 'Verde', quantity: 2, unitPriceClp: 5000, imageUrl: '/products/busto-rostro-verde.jpg' },
  { name: 'Llavero', quantity: 1, unitPriceClp: 2000, imageUrl: '/products/placeholder.svg' },
];

describe('buildWhatsappOrderMessage', () => {
  it('incluye productos, totales, contacto y despacho a domicilio', () => {
    const msg = buildWhatsappOrderMessage({
      items,
      contact,
      delivery: { method: 'domicilio', region: 'metropolitana', address: 'Av. Siempre Viva 742' },
      shippingCostClp: 3500,
    });

    expect(msg).toContain('• 2 × Busto Rostro (Verde): $10.000');
    expect(msg).toContain('• 1 × Llavero: $2.000');
    expect(msg).toContain('Subtotal: $12.000');
    expect(msg).toContain('Envío: $3.500');
    expect(msg).toContain('*Total: $15.500*');
    expect(msg).toContain('Nombre: Ana Pérez');
    expect(msg).toContain('Email: ana@example.com');
    expect(msg).toContain('Teléfono: +56912345678');
    expect(msg).toContain('Región: Región Metropolitana');
    expect(msg).toContain('Dirección: Av. Siempre Viva 742');
  });

  it('agrega el enlace a la foto de cada producto, salvo el placeholder', () => {
    const msg = buildWhatsappOrderMessage({ items, contact, delivery: { method: 'retiro' }, shippingCostClp: 0 });

    expect(msg).toContain('• 2 × Busto Rostro (Verde): $10.000\n  Foto: https://madlayerz.cl/products/busto-rostro-verde.jpg');
    expect(msg).not.toContain('placeholder.svg');
  });

  it('deja intactas las fotos que ya son URL completas', () => {
    const msg = buildWhatsappOrderMessage({
      items: [{ name: 'Gato', quantity: 1, unitPriceClp: 3000, imageUrl: 'https://cdn.example.com/gato.jpg' }],
      contact,
      delivery: { method: 'retiro' },
      shippingCostClp: 0,
    });

    expect(msg).toContain('Foto: https://cdn.example.com/gato.jpg');
  });

  it('indica retiro sin dirección ni costo de envío', () => {
    const msg = buildWhatsappOrderMessage({ items, contact, delivery: { method: 'retiro' }, shippingCostClp: 0 });

    expect(msg).toContain('Retiro en punto físico');
    expect(msg).toContain('Envío: $0');
    expect(msg).not.toContain('Dirección:');
  });
});

describe('whatsappOrderUrl', () => {
  it('apunta al WhatsApp de la tienda con el mensaje codificado', () => {
    const url = whatsappOrderUrl({ items, contact, delivery: { method: 'retiro' }, shippingCostClp: 0 });

    expect(url.startsWith('https://wa.me/56945506614?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('Nombre: Ana Pérez');
  });
});
