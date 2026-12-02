import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/require-admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin-client';
import { MODEL_BUCKET, isAllowedModelFile, isValidModelUrl, safeFileName } from '@/lib/orders/models';

/**
 * Modelo 3D de un producto: enlace (MakerWorld, Cults3D…) y/o archivo propio.
 *
 * GET    → datos del modelo y, si hay archivo, un enlace firmado por 1 hora.
 * PATCH  { modelUrl }             → guarda o borra (null) el enlace.
 * POST   { fileName }             → enlace firmado para subir el archivo directo
 *                                   a Supabase (sin pasar por Vercel, que limita
 *                                   el tamaño de las peticiones).
 * PUT    { path, fileName }       → registra el archivo ya subido.
 * DELETE                          → borra el archivo.
 */
type Params = { params: { productId: string } };

const UUID = /^[0-9a-f-]{36}$/i;

async function current(productId: string) {
  const client = createAdminSupabaseClient();
  const { data, error } = await client
    .from('product_models')
    .select('model_url, file_path, file_name')
    .eq('product_id', productId)
    .maybeSingle();
  return { client, data: data as { model_url: string | null; file_path: string | null; file_name: string | null } | null, error };
}

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(_request: Request, { params }: Params) {
  await requireAdmin();
  if (!UUID.test(params.productId)) return bad('Producto inválido');

  const { client, data, error } = await current(params.productId);
  if (error) return bad(error.message, 500);

  // Dos enlaces firmados (1 hora): uno descarga el archivo con su nombre y el
  // otro lo sirve tal cual, para que Bambu Studio lo abra.
  let fileUrl: string | null = null;
  let openUrl: string | null = null;
  if (data?.file_path) {
    const bucket = client.storage.from(MODEL_BUCKET);
    const [download, open] = await Promise.all([
      bucket.createSignedUrl(data.file_path, 60 * 60, { download: data.file_name ?? true }),
      bucket.createSignedUrl(data.file_path, 60 * 60),
    ]);
    fileUrl = download.data?.signedUrl ?? null;
    openUrl = open.data?.signedUrl ?? null;
  }

  return NextResponse.json({
    modelUrl: data?.model_url ?? null,
    fileName: data?.file_name ?? null,
    hasFile: Boolean(data?.file_path),
    fileUrl,
    openUrl,
  });
}

export async function PATCH(request: Request, { params }: Params) {
  await requireAdmin();
  if (!UUID.test(params.productId)) return bad('Producto inválido');

  const body = await request.json().catch(() => ({}));
  const modelUrl = typeof body.modelUrl === 'string' ? body.modelUrl.trim() : null;
  if (modelUrl && !isValidModelUrl(modelUrl)) return bad('El enlace no es válido.');

  const client = createAdminSupabaseClient();
  const { error } = await client
    .from('product_models')
    .upsert({ product_id: params.productId, model_url: modelUrl || null, updated_at: new Date().toISOString() });
  if (error) return bad(error.message, 500);

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, { params }: Params) {
  await requireAdmin();
  if (!UUID.test(params.productId)) return bad('Producto inválido');

  const body = await request.json().catch(() => ({}));
  const fileName = typeof body.fileName === 'string' ? body.fileName : '';
  if (!isAllowedModelFile(fileName)) return bad('Formato no admitido. Usa .3mf, .stl, .step u .obj.');

  const path = `${params.productId}/${Date.now()}-${safeFileName(fileName)}`;
  const client = createAdminSupabaseClient();
  const { data, error } = await client.storage.from(MODEL_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return bad(error?.message ?? 'No se pudo preparar la subida.', 500);

  return NextResponse.json({ path: data.path, token: data.token });
}

export async function PUT(request: Request, { params }: Params) {
  await requireAdmin();
  if (!UUID.test(params.productId)) return bad('Producto inválido');

  const body = await request.json().catch(() => ({}));
  const path = typeof body.path === 'string' ? body.path : '';
  const fileName = typeof body.fileName === 'string' ? body.fileName.slice(0, 120) : '';
  if (!path.startsWith(`${params.productId}/`) || path.includes('..')) return bad('Ruta inválida');

  const { client, data } = await current(params.productId);
  const { error } = await client.from('product_models').upsert({
    product_id: params.productId,
    file_path: path,
    file_name: fileName || path.split('/').pop(),
    updated_at: new Date().toISOString(),
  });
  if (error) return bad(error.message, 500);

  // El archivo anterior queda reemplazado: se borra del bucket.
  if (data?.file_path && data.file_path !== path) {
    await client.storage.from(MODEL_BUCKET).remove([data.file_path]);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  await requireAdmin();
  if (!UUID.test(params.productId)) return bad('Producto inválido');

  const { client, data } = await current(params.productId);
  if (data?.file_path) await client.storage.from(MODEL_BUCKET).remove([data.file_path]);

  const { error } = await client
    .from('product_models')
    .update({ file_path: null, file_name: null, updated_at: new Date().toISOString() })
    .eq('product_id', params.productId);
  if (error) return bad(error.message, 500);

  return NextResponse.json({ ok: true });
}
