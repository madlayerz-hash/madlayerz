import Link from 'next/link';
import { randomBytes } from 'crypto';
import webpush from 'web-push';
import { CopyField } from '@/components/admin/orders/CopyField';
import { VAPID_PROBLEM_TEXT, checkVapidKeys } from '@/lib/push/vapid-check';

export const dynamic = 'force-dynamic';

/**
 * Ayuda para configurar las notificaciones: muestra qué variables faltan en
 * Vercel y genera valores nuevos para copiarlas. Sólo la ve el administrador.
 */
export default function NotificacionesPage() {
  // Las claves VAPID no sólo deben existir: deben tener el formato correcto y
  // ser pareja. Si están mal pegadas, se ofrece un par nuevo para reemplazarlas.
  const vapidProblem = checkVapidKeys(process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const vapidOk = vapidProblem === null;
  const has = {
    VAPID_PUBLIC_KEY:
      vapidOk ||
      (Boolean(process.env.VAPID_PUBLIC_KEY) &&
        vapidProblem !== 'publica-invalida' &&
        vapidProblem !== 'no-forman-par'),
    VAPID_PRIVATE_KEY:
      vapidOk ||
      (Boolean(process.env.VAPID_PRIVATE_KEY) &&
        vapidProblem !== 'privada-invalida' &&
        vapidProblem !== 'no-forman-par'),
    CRON_SECRET: Boolean(process.env.CRON_SECRET),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
  };
  const missingVapid = !vapidOk;
  const keys = missingVapid ? webpush.generateVAPIDKeys() : null;
  const cronSecret = has.CRON_SECRET ? null : randomBytes(24).toString('base64url');
  const allSet = Object.values(has).every(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/pedidos" className="text-sm underline underline-offset-2">
        ← Pedidos
      </Link>
      <h1 className="text-2xl font-bold" style={{ color: 'var(--heading)' }}>
        Configurar notificaciones
      </h1>

      <ul className="glass-card flex flex-col gap-1 p-5 text-sm">
        {Object.entries(has).map(([name, ok]) => (
          <li key={name}>
            {ok ? '✅' : '❌'} <code>{name}</code>
          </li>
        ))}
      </ul>

      {vapidProblem && vapidProblem !== 'falta' && (
        <p className="rounded-xl border border-red-500/40 p-3 text-sm text-red-500">
          {VAPID_PROBLEM_TEXT[vapidProblem]} Reemplaza las dos con el par nuevo de abajo (en Vercel: ⋯ → Edit en cada
          una, en los tres entornos) y vuelve a desplegar.
        </p>
      )}

      {allSet ? (
        <p>
          Todo configurado. Vuelve a{' '}
          <Link href="/admin/pedidos" className="underline">
            Pedidos
          </Link>{' '}
          y toca «Activar notificaciones en este teléfono».
        </p>
      ) : (
        <>
          <ol className="glass-card flex list-decimal flex-col gap-2 p-5 pl-9 text-sm">
            <li>Abre vercel.com → proyecto madlayerz → Settings → Environment Variables.</li>
            <li>Agrega cada variable de abajo con «Copiar nombre» y «Copiar valor». Marca los tres entornos.</li>
            <li>Ve a Deployments → el último → ⋯ → Redeploy.</li>
            <li>Vuelve a esta página: todo debería aparecer con ✅.</li>
          </ol>
          <p className="text-sm opacity-80">
            Estos valores se generan de nuevo cada vez que abres la página. Copia todos de una vez, sin recargar.
          </p>
          {keys && (
            <>
              <CopyField name="VAPID_PUBLIC_KEY" value={keys.publicKey} />
              <CopyField name="VAPID_PRIVATE_KEY" value={keys.privateKey} />
            </>
          )}
          {cronSecret && <CopyField name="CRON_SECRET" value={cronSecret} />}
          {!has.SUPABASE_SERVICE_ROLE_KEY && (
            <p className="text-sm">
              Falta <code>SUPABASE_SERVICE_ROLE_KEY</code>: cópiala desde Supabase → Project Settings → API →
              service_role.
            </p>
          )}
        </>
      )}
    </div>
  );
}
