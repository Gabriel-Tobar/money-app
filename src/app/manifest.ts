import type { MetadataRoute } from 'next';

/** O que o celular usa para criar o atalho na tela de início: a moeda, o nome e a abertura em tela cheia. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Money', short_name: 'Money', start_url: '/inicio', scope: '/', display: 'standalone', lang: 'pt-BR',
    background_color: '#f2f5f3', theme_color: '#f2f5f3',
    icons: [
      { src: '/marca/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/marca/icone-512.webp', sizes: '512x512', type: 'image/webp' },
      { src: '/marca/icone-recorte.webp', sizes: '512x512', type: 'image/webp', purpose: 'maskable' },
    ],
  };
}
