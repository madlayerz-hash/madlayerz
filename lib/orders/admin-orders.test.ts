import { describe, it, expect } from 'vitest';
import { mapAdminOrder, whatsappNumber } from './admin-orders';

const row = {
  id: 'o1',
  created_at: '2026-12-02T10:00:00Z',
  customer_name: 'Ana',
  customer_email: 'ana@example.com',
  customer_phone: '+56 9 1234 5678',
  delivery_method: 'domicilio' as const,
  region: 'metropolitana',
  address: 'Calle 1',
  shipping_cost_clp: 3500,
  subtotal_clp: 10000,
  total_clp: 13500,
  payment_method: 'whatsapp',
  status: 'pendiente_pago',
  stage: null,
  stage_updated_at: null,
  order_items: [
    {
      product_id: 'p1',
      quantity: 2,
      unit_price_clp: 5000,
      variant_name: 'Verde',
      products: {
        name: 'Busto',
        image_url: '/products/busto-rostro-1.jpg',
        product_variants: [{ name: 'Verde', image_url: '/products/busto-rostro-verde.jpg' }],
      },
    },
    { product_id: 'p2', quantity: 1, unit_price_clp: 2000, variant_name: null, products: null },
  ],
};

describe('mapAdminOrder', () => {
  it('usa la foto del color elegido y trata la fase faltante como «nuevo»', () => {
    const order = mapAdminOrder(row);
    expect(order.stage).toBe('nuevo');
    expect(order.items[0].imageUrl).toBe('/products/busto-rostro-verde.jpg');
    expect(order.items[1].name).toBe('Producto eliminado');
  });
});

describe('whatsappNumber', () => {
  it('normaliza celulares chilenos', () => {
    expect(whatsappNumber('+56 9 1234 5678')).toBe('56912345678');
    expect(whatsappNumber('9 1234 5678')).toBe('56912345678');
  });
});
