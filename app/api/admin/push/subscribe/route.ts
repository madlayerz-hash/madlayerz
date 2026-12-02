import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/require-admin';
import { createAdminSupabaseClient } from '@/lib/supabase/admin-client';

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
});

/** Guarda la suscripción push de un teléfono del administrador. */
export async function POST(request: Request) {
  const profile = await requireAdmin();
  const parsed = subscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Suscripción inválida' }, { status: 400 });

  const { endpoint, keys } = parsed.data;
  const client = createAdminSupabaseClient();
  const { error } = await client
    .from('push_subscriptions')
    .upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth, user_id: profile.id }, { onConflict: 'endpoint' });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
