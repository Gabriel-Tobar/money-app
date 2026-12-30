import Link from 'next/link';
import type { TotalPorCategoria } from '@/banco/tipos';
import type { Textos } from '@/lib/idioma';
import { endereco } from '@/lib/painel';
import { Selo } from './icone';

/** Categorias da maior para a menor. O que passa do limite vira "Outras". */
export function BarrasDeCategoria({ itens, de, ate, limite = 99, entradas, x: { t, dado, formatar, porcento } }: { itens: TotalPorCategoria[]; de?: string; ate?: string; limite?: number; entradas?: boolean; x: Textos }) {
  const total = itens.reduce((s, i) => s + i.total, 0);
  const cabem = itens.length > limite + 1 ? itens.slice(0, limite) : itens;
  const resto = itens.slice(cabem.length);
  const maior = itens[0]?.total ?? 1;
  const barra = (nome: string, valor: number, icone: string, cor: string) => (
    <>
      <Selo icone={icone} cor={cor} tamanho={36} />
      <span>{nome}</span>
      <span className="num">{formatar(valor)}<small>{porcento(valor / total)}</small></span>
      <span className={`barra-trilho ${entradas ? 'entradas' : ''}`}><i style={{ width: `${Math.min(100, (valor / maior) * 100)}%` }} /></span>
    </>
  );
  return (
    <div className="barras">
      {cabem.map((i) => de && ate
        ? <Link key={i.nome} className="barra-item" href={endereco('/lancamentos', { de, ate, categoria: String(i.categoria_id ?? 'nenhuma') })}>{barra(dado(i.nome), i.total, i.icone, i.cor)}</Link>
        : <div key={i.nome} className="barra-item">{barra(dado(i.nome), i.total, i.icone, i.cor)}</div>)}
      {resto.length > 0 && <div className="barra-item">{barra(t('Outras {n} categorias', { n: resto.length }), resto.reduce((s, i) => s + i.total, 0), 'etiqueta', '#8a948f')}</div>}
    </div>
  );
}
