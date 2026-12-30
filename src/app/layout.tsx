import type { Metadata, Viewport } from 'next';
import { Funnel_Display, Funnel_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

// Downloaded at build time and served from this site, so visitors never call Google.
const display = Funnel_Display({ subsets: ['latin'], variable: '--font-funnel-display' });
const sans = Funnel_Sans({ subsets: ['latin'], variable: '--font-funnel-sans' });

export const metadata: Metadata = {
  title: 'Ripple 750: ask about this page',
  description: 'A product page chat that runs on your own AI account through AI Connect.',
};

export const viewport: Viewport = { themeColor: '#f3f5f5' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
