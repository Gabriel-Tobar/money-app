import type { NextConfig } from 'next';

// Sistema pessoal e local: sem telemetria do framework.
process.env.NEXT_TELEMETRY_DISABLED = '1';

const config: NextConfig = {
  devIndicators: false,
  agentRules: false,
  poweredByHeader: false,
  // O servidor procura o motion nesta pasta; na Vercel ela só vai junto se for pedida.
  outputFileTracingIncludes: { '/*': ['./public/motion/**/*'] },
  experimental: {
    agentUpgrade: false,
    serverActions: { bodySizeLimit: '4mb' },
  },
};

export default config;
