import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { AvisosProvider } from '@/componentes/avisos';
import { CarregamentoProvider } from '@/componentes/carregamento';
import { TextosProvider } from '@/componentes/textos';
import { encontrarMotion } from '@/lib/motion';
import { preferencias, textos } from '@/lib/preferencias';
import './globals.css';

const texto = localFont({ src: '../fontes/onest-latin-wght-normal.woff2', weight: '100 900', variable: '--fonte-texto' });
const leitura = localFont({
  src: [
    { path: '../fontes/newsreader-latin-opsz-normal.woff2', style: 'normal', weight: '200 800' },
    { path: '../fontes/newsreader-latin-opsz-italic.woff2', style: 'italic', weight: '200 800' },
  ],
  variable: '--fonte-leitura',
  preload: false,
});

export const generateMetadata = async (): Promise<Metadata> => ({
  title: { default: 'Money', template: '%s · Money' },
  description: (await textos()).t('Sua organização financeira: gastos, entradas, contas, cartões, orçamento e metas em um só lugar.'),
});
export const generateViewport = async (): Promise<Viewport> => ({
  themeColor: (await preferencias()).tema === 'escuro' ? '#0e1613' : '#f2f5f3', width: 'device-width', initialScale: 1, viewportFit: 'cover',
});
export const dynamic = 'force-dynamic';

export default async function Raiz({ children }: { children: ReactNode }) {
  const { tema, idioma } = await preferencias();
  return (
    <html lang={idioma === 'pt' ? 'pt-BR' : idioma} data-tema={tema} className={`${texto.variable} ${leitura.variable}`}>
      <body>
        <TextosProvider idioma={idioma}>
          <AvisosProvider>
            <CarregamentoProvider motion={encontrarMotion()}>{children}</CarregamentoProvider>
          </AvisosProvider>
        </TextosProvider>
      </body>
    </html>
  );
}
