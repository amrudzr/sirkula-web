import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/app',
    name: 'Sirkula — Smart RVM & Reward',
    short_name: 'Sirkula',
    description:
      'Aplikasi penyetoran, pemulihan, dan keterlacakan kemasan minuman (PET, Aluminium, Cup) berbasis AIoT dalam ekosistem ekonomi sirkular.',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F4F9FB',
    theme_color: '#0472A2',
    lang: 'id',
    categories: ['utilities', 'lifestyle'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Scan QR Mesin RVM',
        short_name: 'Scan QR',
        description: 'Langsung buka kamera untuk setor kemasan di mesin Smart RVM',
        url: '/app/scan',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'Lokasi Mesin RVM',
        short_name: 'Lokasi',
        description: 'Cari titik mesin Smart RVM Sirkula terdekat',
        url: '/app/lokasi',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
    ],
  };
}
