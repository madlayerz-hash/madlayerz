import { describe, it, expect, vi, beforeEach } from 'vitest';

const { calls, storage } = vi.hoisted(() => {
  const calls: { table: string; op: string; payload?: unknown }[] = [];
  const storage = {
    createSignedUploadUrl: vi.fn(async (path: string) => ({ data: { path, token: 'tok' }, error: null })),
    remove: vi.fn(async () => ({ error: null })),
    createSignedUrl: vi.fn(async (path: string) => ({ data: { signedUrl: `https://s/${path}?t=1` }, error: null })),
  };
  return { calls, storage };
});

let existing: { model_url: string | null; file_path: string | null; file_name: string | null } | null = null;

vi.mock('@/lib/auth/require-admin', () => ({ requireAdmin: async () => ({ id: 'admin' }) }));
vi.mock('@/lib/supabase/admin-client', () => ({
  createAdminSupabaseClient: () => ({
    storage: { from: () => storage },
    from: (table: string) => {
      const q = {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({ data: existing, error: null }),
        upsert: async (payload: unknown) => {
          calls.push({ table, op: 'upsert', payload });
          return { error: null };
        },
        update: (payload: unknown) => {
          calls.push({ table, op: 'update', payload });
          return q;
        },
      };
      return q;
    },
  }),
}));

import { DELETE, GET, PATCH, POST, PUT } from './route';

const ID = '11111111-2222-3333-4444-555555555555';
const req = (method: string, body?: unknown) =>
  new Request('http://x', { method, body: body === undefined ? undefined : JSON.stringify(body) });

describe('/api/admin/product-models/[productId]', () => {
  beforeEach(() => {
    calls.length = 0;
    existing = null;
    storage.remove.mockClear();
  });

  it('rechaza ids que no son uuid', async () => {
    expect((await GET(req('GET'), { params: { productId: '../x' } })).status).toBe(400);
  });

  it('guarda un enlace válido y rechaza uno inválido', async () => {
    expect(
      (await PATCH(req('PATCH', { modelUrl: 'https://makerworld.com/en/models/1' }), { params: { productId: ID } }))
        .status
    ).toBe(200);
    expect(calls[0].payload).toMatchObject({ product_id: ID, model_url: 'https://makerworld.com/en/models/1' });
    expect((await PATCH(req('PATCH', { modelUrl: 'javascript:alert(1)' }), { params: { productId: ID } })).status).toBe(
      400
    );
  });

  it('prepara la subida sólo para formatos de modelo', async () => {
    const ok = await POST(req('POST', { fileName: 'Gato Mármol.3mf' }), { params: { productId: ID } });
    expect(ok.status).toBe(200);
    expect((await ok.json()).path).toMatch(new RegExp(`^${ID}/\\d+-Gato-Marmol\\.3mf$`));
    expect((await POST(req('POST', { fileName: 'virus.exe' }), { params: { productId: ID } })).status).toBe(400);
  });

  it('no acepta rutas de otro producto y borra el archivo reemplazado', async () => {
    expect((await PUT(req('PUT', { path: 'otro/archivo.3mf' }), { params: { productId: ID } })).status).toBe(400);
    existing = { model_url: null, file_path: `${ID}/viejo.3mf`, file_name: 'viejo.3mf' };
    expect(
      (await PUT(req('PUT', { path: `${ID}/nuevo.3mf`, fileName: 'nuevo.3mf' }), { params: { productId: ID } })).status
    ).toBe(200);
    expect(storage.remove).toHaveBeenCalledWith([`${ID}/viejo.3mf`]);
  });

  it('entrega enlaces firmados y permite quitar el archivo', async () => {
    existing = { model_url: 'https://cults3d.com/x', file_path: `${ID}/a.3mf`, file_name: 'a.3mf' };
    const body = await (await GET(req('GET'), { params: { productId: ID } })).json();
    expect(body).toMatchObject({ modelUrl: 'https://cults3d.com/x', hasFile: true, fileName: 'a.3mf' });
    expect(body.openUrl).toContain(`${ID}/a.3mf`);
    expect((await DELETE(req('DELETE'), { params: { productId: ID } })).status).toBe(200);
    expect(storage.remove).toHaveBeenCalledWith([`${ID}/a.3mf`]);
  });
});
