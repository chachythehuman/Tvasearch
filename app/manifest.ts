import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TVA Terminal Cronológico',
    short_name: 'TVA Terminal',
    description: 'Consola retro-futurista de la TVA inspirada en Loki. Monitorea desvíos temporales, eventos Nexus y registros históricos.',
    start_url: '/',
    display: 'standalone',
    background_color: '#120c0a',
    theme_color: '#ffb000',
    icons: [
      {
        src: '/icon-192x192.jpg',
        sizes: '192x192',
        type: 'image/jpeg',
      },
      {
        src: '/icon-512x512.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
