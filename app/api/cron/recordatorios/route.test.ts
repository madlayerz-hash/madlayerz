import { describe, it, expect, vi, beforeEach } from 'vitest';

const { sendPushToAdmins, fetchAdminOrdersByStage } = vi.hoisted(() => ({
  sendPushToAdmins: vi.fn().mockResolvedValue({ sent: 1, failed: 0 }),
  fetchAdminOrdersByStage: vi.fn(),
}));

vi.mock('@/lib/supabase/admin-client', () => ({ createAdminSupabaseClient: () => ({}) }));
vi.mock('@/lib/push/send', () => ({ pushIsConfigured: () => true, sendPushToAdmins }));
vi.mock('@/lib/orders/admin-orders', () => ({ fetchAdminOrdersByStage }));

import { GET } from './route';

const order = (id: string, stage: string) => ({
  id,
  customerName: `Cliente ${id}`,
  totalClp: 1000,
  stage,
  items: [{ name: 'Llavero', quantity: 1, variantName: null }],
});

describe('GET /api/cron/recordatorios', () => {
  beforeEach(() => {
    process.env.CRON_SECRET = 'secreto';
    sendPushToAdmins.mockClear();
  });

  it('rechaza llamadas sin la clave del cron', async () => {
    const response = await GET(new Request('http://x/api/cron/recordatorios'));
    expect(response.status).toBe(401);
    expect(sendPushToAdmins).not.toHaveBeenCalled();
  });

  it('envía un recordatorio por cada pedido abierto', async () => {
    fetchAdminOrdersByStage.mockResolvedValue([order('b', 'imprimiendo'), order('a', 'nuevo')]);
    const response = await GET(
      new Request('http://x/api/cron/recordatorios', { headers: { authorization: 'Bearer secreto' } })
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ orders: 2, sent: 2 });
    expect(sendPushToAdmins).toHaveBeenCalledTimes(2);
    // El más antiguo primero.
    expect(sendPushToAdmins.mock.calls[0][0].body).toContain('Fase actual: Nuevo');
    expect(fetchAdminOrdersByStage.mock.calls[0][1]).not.toContain('entregado');
  });
});
