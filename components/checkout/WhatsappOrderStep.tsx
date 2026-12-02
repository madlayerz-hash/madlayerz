import Link from 'next/link';

/**
 * Último paso del checkout mientras los pagos en línea no están habilitados:
 * el pedido ya se abrió en WhatsApp; aquí queda un botón por si no se abrió.
 */
export function WhatsappOrderStep({ url }: { url: string }) {
  return (
    <div className="glass-card flex flex-col items-center gap-4 p-8 text-center">
      <h2 className="text-xl font-bold" style={{ color: 'var(--heading)' }}>
        Envía tu pedido por WhatsApp
      </h2>
      <p className="max-w-md text-sm opacity-85">
        Abrimos WhatsApp con tu pedido ya escrito: productos, datos de contacto y entrega. Solo
        tienes que enviar el mensaje y te respondemos para coordinar el pago y la entrega.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-full bg-brand px-6 py-3 font-semibold text-white"
      >
        Si no se abrió, toca aquí para enviarlo
      </a>
      <Link href="/catalogo" className="text-sm underline underline-offset-2">
        Seguir viendo el catálogo
      </Link>
    </div>
  );
}
