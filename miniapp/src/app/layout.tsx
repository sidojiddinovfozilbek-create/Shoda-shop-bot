import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import TelegramProvider from '@/providers/TelegramProvider';
import '@/styles/globals.css';

const serif = Cormorant_Garamond({ subsets: ['latin', 'cyrillic'], weight: ['500', '600', '700'], variable: '--font-serif', display: 'swap' });
const sans = Jost({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Shoda Shop',
  description: 'Shoda Shop — pijama, pinuar va parfyum',
  icons: { icon: '/images/logo.jpg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#F7F4F2',
};

// Mavzu sahifa chizilishidan oldin qo'llansin (miltillamasligi uchun)
const themeScript = `try{var t=localStorage.getItem('shoda-theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" data-theme="mono" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <TelegramProvider>{children}</TelegramProvider>
      </body>
    </html>
  );
}
