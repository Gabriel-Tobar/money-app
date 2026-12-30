import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { hoje, maiuscula, mesDe, somarMes } from '@/lib/datas';
import type { Textos } from '@/lib/idioma';
import { endereco } from '@/lib/painel';

export const Topo = ({ titulo, children }: { titulo: string; children?: ReactNode }) => (
  <header className="topo"><h1>{titulo}</h1><div className="topo-acoes">{children}</div></header>
);

export function NavegaMes({ mes, caminho, filtros = {}, x: { t, nomeDoMes } }: { mes: string; caminho: string; filtros?: Record<string, string>; x: Textos }) {
  const atual = mesDe(hoje());
  const para = (m: string) => endereco(caminho, filtros, { mes: m === atual ? '' : m });
  return (
    <>
      {mes !== atual && <Link href={para(atual)} className="botao-texto">{t('Voltar para hoje')}</Link>}
      <div className="navega-mes">
        <Link href={para(somarMes(mes, -1))} className="botao-icone" aria-label={t('Mês anterior')}><ChevronLeft size={18} /></Link>
        <strong aria-live="polite">{maiuscula(nomeDoMes(mes))}</strong>
        <Link href={para(somarMes(mes, 1))} className="botao-icone" aria-label={t('Próximo mês')}><ChevronRight size={18} /></Link>
      </div>
    </>
  );
}

export const Folha = ({ titulo, detalhe, acao, className = '', children }: { titulo?: string; detalhe?: ReactNode; acao?: ReactNode; className?: string; children: ReactNode }) => (
  <section className={`folha ${className}`}>
    {titulo && <div className="folha-topo"><div><h2>{titulo}</h2>{detalhe && <p>{detalhe}</p>}</div>{acao}</div>}
    {children}
  </section>
);

export const Vazio = ({ titulo, children, centro }: { titulo?: string; children: ReactNode; centro?: boolean }) => (
  <div className={`vazio ${centro ? 'centro' : ''}`}>{titulo && <strong>{titulo}</strong>}{children}</div>
);

/** Número grande dos cartões. A quantidade de letras decide o tamanho. */
export const Valor = ({ children, ruim }: { children: string; ruim?: boolean }) => (
  <span className={`valor ${ruim ? 'ruim' : ''}`} style={{ '--letras': children.length } as CSSProperties}>{children}</span>
);

export type Tom = 'bom' | 'alerta' | 'erro' | undefined;
export const Etiqueta = ({ tom, children }: { tom?: Tom; children: ReactNode }) => <span className="etiqueta" data-tom={tom}>{children}</span>;

export function Medidor({ valor, total, previsto = 0, tom, rotulo }: { valor: number; total: number; previsto?: number; tom?: Tom; rotulo: string }) {
  const parte = (n: number) => `${Math.min(100, total > 0 ? Math.max(0, (n / total) * 100) : 0)}%`;
  return (
    <div className="medidor" data-tom={tom} role="meter" aria-label={rotulo} aria-valuemin={0} aria-valuemax={Math.max(total, valor)} aria-valuenow={Math.max(0, valor)}>
      {previsto > 0 && <i className="previsto" style={{ width: parte(valor + previsto) }} />}
      <i style={{ width: parte(valor) }} />
    </div>
  );
}
