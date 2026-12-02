import { describe, it, expect, vi } from 'vitest';

const update = vi.fn();
const chain = {
  update: (payload: unknown) => {
    update(payload);
    return chain;
  },
  eq: () => chain,
  select: () => chain,
  maybeSingle: async () => ({ data: { id: 'o1', customer_name: 'Ana', stage: 'imprimiendo' }, error: null }),
};

vi.mock('@/lib/auth/require-admin', () => ({ requireAdmin: async () => ({ id: 'admin' }) }));
vi.mock('@/lib/supabase/server-client', () => ({ createServerSupabaseClient: async () => ({ from: () => chain }) }));

import { PATCH } from './route';

const call = (body: unknown) =>
  PATCH(new Request('http://x', { method: 'PATCH', body: JSON.stringify(body) }), { params: { id: 'o1' } });

describe('PATCH /api/admin/orders/[id]', () => {
  it('cambia la fase y responde con la etiqueta', async () => {
    const response = await call({ stage: 'imprimiendo' });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ customerName: 'Ana', stageLabel: 'Imprimiendo' });
    expect(update.mock.calls.at(-1)?.[0]).toMatchObject({ stage: 'imprimiendo' });
  });

  it('rechaza fases desconocidas', async () => {
    expect((await call({ stage: 'volando' })).status).toBe(400);
  });

  it('sigue aceptando el estado de pago', async () => {
    expect((await call({ status: 'pagado' })).status).toBe(200);
    expect((await call({ status: 'regalado' })).status).toBe(400);
  });
});
