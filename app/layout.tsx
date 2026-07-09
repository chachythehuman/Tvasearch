import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'TVA Terminal Cronológico - Time Variance Authority',
  description: 'Consola retro-futurista de la TVA inspirada en Loki. Monitorea desvíos temporales, eventos Nexus y registros históricos.',
  applicationName: 'TVA Terminal',
  appleWebApp: {
    capable: true,
    title: 'TVA Terminal',
    statusBarStyle: 'black-translucent',
  },
};

export const viewport: Viewport = {
  themeColor: '#120c0a',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="es" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#120c0a] text-[#ffb000] font-mono min-h-screen overflow-x-hidden selection:bg-[#ffb000] selection:text-[#120c0a]" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
