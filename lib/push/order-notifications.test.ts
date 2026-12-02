import { describe, it, expect } from 'vitest';
import { itemsSummary, newOrderNotification, reminderNotification } from './order-notifications';

const order = {
  id: 'abcdef12-3456-7890-abcd-ef1234567890',
  customerName: 'Ana',
  totalClp: 13500,
  stage: 'nuevo',
  itemsText: '2× Busto Rostro (Verde)',
};

describe('notificaciones de pedidos', () => {
  it('el aviso de pedido nuevo ofrece avanzar a «Buscando modelo»', () => {
    const n = newOrderNotification(order);
    expect(n.title).toContain('Ana');
    expect(n.body).toContain('$13.500');
    expect(n.url).toBe('/admin/pedidos/abcdef12-3456-7890-abcd-ef1234567890');
    expect(n.nextStage).toBe('buscando_modelo');
    expect(n.nextLabel).toBe('Buscando modelo');
  });

  it('el recordatorio muestra la fase actual y la siguiente', () => {
    const n = reminderNotification({ ...order, stage: 'imprimiendo' });
    expect(n.body).toContain('Fase actual: Imprimiendo');
    expect(n.body).toContain('#ABCDEF12');
    expect(n.nextLabel).toBe('Mano de obra');
  });

  it('un pedido terminado ofrece pasar a entregado', () => {
    expect(reminderNotification({ ...order, stage: 'terminado' }).nextStage).toBe('entregado');
  });

  it('resume los productos y recorta si es muy largo', () => {
    expect(itemsSummary([{ name: 'Llavero', quantity: 1 }, { name: 'Busto', quantity: 2, variantName: 'Verde' }])).toBe(
      '1× Llavero, 2× Busto (Verde)'
    );
    const long = itemsSummary(Array.from({ length: 10 }, () => ({ name: 'Producto largo', quantity: 1 })));
    expect(long.length).toBeLessThanOrEqual(88);
    expect(long.endsWith('…')).toBe(true);
  });
});
