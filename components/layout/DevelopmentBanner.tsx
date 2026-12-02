import { CONTACT, DEV_NOTICE, SITE_IN_DEVELOPMENT, whatsappUrl } from '@/lib/site';

/**
 * Aviso permanente de que el sitio está en desarrollo y los pagos no funcionan.
 *
 * Va antes del `<Header>`, que es `sticky top-0`: así la franja se desplaza con
 * la página y el header se queda fijo debajo, en vez de taparse entre sí.
 *
 * Colores fijos en vez de tokens del tema: el aviso tiene que verse igual de
 * fuerte en claro y en oscuro, y un token que cambia con el tema no garantiza
 * el contraste de una franja de advertencia.
 */
export function DevelopmentBanner() {
  if (!SITE_IN_DEVELOPMENT) return null;

  return (
    <div
      role="status"
      className="px-4 py-2.5 text-center text-sm font-semibold sm:text-base"
      style={{ backgroundColor: '#facc15', color: '#422006' }}
    >
      <span className="mr-1" aria-hidden="true">
        ⚠
      </span>
      {DEV_NOTICE.banner}.{' '}
      <a
        href={whatsappUrl('Hola, vi la página y quiero encargar una pieza.')}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        Escríbenos por WhatsApp
      </a>{' '}
      o por{' '}
      <a
        href={`https://instagram.com/${CONTACT.instagram}`}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        Instagram
      </a>
      .
    </div>
  );
}
