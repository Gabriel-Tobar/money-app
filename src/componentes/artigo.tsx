import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Textos } from '@/lib/idioma';
import { Sumario, TopoDoArtigo } from './leitura';

type Secao = { id: string; titulo: string; resumo?: string; texto: ReactNode };
export type Documento = { chamada: string; minutos: number; abertura: string; secoes: Secao[] };

export function Artigo({ titulo, documento, proximo, x: { t, idioma } }: { titulo: string; documento: Documento; proximo: { href: string; titulo: string }; x: Textos }) {
  const { chamada, minutos, abertura, secoes } = documento;
  return (
    <>
      <TopoDoArtigo />
      <main>
        <header className="artigo-capa">
          <div>
            <h1>{titulo}</h1>
            <p className="chamada">{chamada}</p>
            <p className="ficha"><span>{t('Em vigor desde 30 de dezembro de 2026')}</span><span>{t('{n} minutos de leitura', { n: minutos })}</span></p>
            {idioma !== 'pt' && <p className="ficha">{t('Esta é uma tradução. Se houver diferença, vale o texto em português.')}</p>}
          </div>
        </header>
        <div className="artigo-corpo">
          <Sumario itens={secoes.map(({ id, titulo: nome }) => ({ id, titulo: nome }))} />
          <article className="prosa">
            <p className="abertura">{abertura}</p>
            {secoes.map((s) => (
              <section key={s.id} id={s.id}>
                <h2>{s.titulo}</h2>
                {s.resumo && <p className="resumo"><strong>{t('Em resumo:')}</strong> {s.resumo}</p>}
                {s.texto}
              </section>
            ))}
          </article>
        </div>
        <div className="artigo-proximo">
          <Link href={proximo.href} replace><span>{t('Leia também')}<strong>{proximo.titulo}</strong></span><ArrowRight size={28} strokeWidth={1.5} aria-hidden /></Link>
        </div>
      </main>
    </>
  );
}

export const Perguntas = ({ itens }: { itens: [string, ReactNode][] }) => (
  <div style={{ marginTop: 8 }}>{itens.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}</div>
);
