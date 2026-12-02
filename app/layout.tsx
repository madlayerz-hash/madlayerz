import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { DevelopmentBanner } from '@/components/layout/DevelopmentBanner';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CartDrawer } from '@/components/cart/CartDrawer';

const geist = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist',
  weight: '100 900',
  display: 'swap',
});

const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Impresión 3D`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ['impresión 3D', 'llaveros 3D', 'figuras 3D', 'maceteros 3D', 'juguetes 3D', 'Chile'],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'es_CL',
    url: SITE_URL,
    title: `${SITE_NAME} — Impresión 3D`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: `${SITE_NAME} — Impresión 3D`, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f8f6' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0d0c' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${geist.variable} ${geistMono.variable}`}>
      <body className="font-sans">
        {/* Sin JS, LayerReveal queda recortado (clip-path del render del servidor) y las
            fotos no se ven; esto lo anula sólo cuando JavaScript está desactivado. */}
        <noscript>
          <style>{'.ml-layer-reveal{clip-path:none!important}'}</style>
        </noscript>
        <ThemeProvider>
          <a href="#contenido" className="skip-link">
            Saltar al contenido
          </a>
          <DevelopmentBanner />
          <Header />
          <div id="contenido">{children}</div>
          <Footer />
          <CartDrawer />
        </ThemeProvider>
      </body>
    </html>
  );
}
