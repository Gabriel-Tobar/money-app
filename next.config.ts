import type { NextConfig } from 'next';

// Sistema pessoal e local: sem telemetria do framework.
process.env.NEXT_TELEMETRY_DISABLED = '1';

const config: NextConfig = {
  devIndicators: false,
  agentRules: false,
  poweredByHeader: false,
  // O servidor procura o motion nesta pasta; na Vercel ela só vai junto se for pedida.
  outputFileTracingIncludes: { '/*': ['./public/motion/**/*'] },
  headers: async () => [
    // Uma página de autorização dentro de outro site poderia colher um toque sem a pessoa perceber.
    { source: '/conectar', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" }, { key: 'Referrer-Policy', value: 'no-referrer' }] },
    { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
  ],
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: '4mb' },
    // Página buscada antes do toque vale por um minuto. Salvar qualquer coisa já descarta todas.
    staleTimes: { static: 60 },
  },
};

export default config;
