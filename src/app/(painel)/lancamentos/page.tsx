import Link from 'next/link';
import * as c from '@/banco/consultas';
import type { Lancamento } from '@/banco/tipos';
import { Filtros } from '@/componentes/filtros';
import { ImportarExtrato } from '@/componentes/importar';
import { NovoLancamento } from '@/componentes/lancamento';
import { Linha } from '@/componentes/linha';
import { NavegaMes, Topo, Vazio } from '@/componentes/pagina';
import { diasEntre, diaValido, fimDoMes, hoje, inicioDoMes, maiuscula } from '@/lib/datas';
import { endereco, lerMes, lerTexto, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Lançamentos');

export default async function Lancamentos({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const x = await textos();
  const { t, formatar, comSinal, nomeDoMes, diaPorExtenso, diaCurto, diaDaSemana, distancia } = x;
  const q = await searchParams;
  const agora = hoje();
  const mes = lerMes(q.mes);
  const filtros = { busca: lerTexto(q.busca), tipo: lerTexto(q.tipo), categoria: lerTexto(q.categoria), origem: lerTexto(q.origem) };
  // Quem vem do Início traz o período de lá em vez de um mês.
  const periodo = diaValido(lerTexto(q.de)) && diaValido(lerTexto(q.ate)) ? { de: lerTexto(q.de), ate: lerTexto(q.ate) } : null;
  const comFiltro = Object.values(filtros).some(Boolean);
  // A busca por texto procura em todos os meses; os demais filtros valem para o mês.
  const lista = c.lancamentos(u.id, { ...filtros, ...(filtros.busca ? {} : (periodo ?? { de: inicioDoMes(mes), ate: fimDoMes(mes) })) }, filtros.busca ? 300 : 2000);

  const dias = new Map<string, Lancamento[]>();
  for (const l of lista) dias.set(l.data, [...(dias.get(l.data) ?? []), l]);
  const efeito = (l: Lancamento) => (l.tipo === 'entrada' ? l.valor : l.tipo === 'saida' ? -l.valor : 0);
  const entradas = lista.reduce((s, l) => s + (l.tipo === 'entrada' && !l.cartao_id ? l.valor : 0), 0);
  const gastos = lista.reduce((s, l) => s + (l.tipo === 'saida' ? l.valor : l.tipo === 'entrada' && l.cartao_id ? -l.valor : 0), 0);

  const contas = c.contas(u.id, agora, true).map(({ id, nome }) => ({ id, nome }));
  const cartoes = c.cartoes(u.id, agora, true).map(({ id, nome }) => ({ id, nome }));
  const categorias = c.categorias(u.id).map(({ usos: _, ...resto }) => resto);

  return (
    <>
      <Topo titulo={t('Lançamentos')}>
        {!filtros.busca && (periodo
          ? <><Link className="botao-texto" href={endereco('/lancamentos', filtros)}>{t('Ver por mês')}</Link><span className="navega-mes"><strong>{t('{de} a {ate}', { de: diaCurto(periodo.de), ate: diaCurto(periodo.ate) })}</strong></span></>
          : <NavegaMes mes={mes} caminho="/lancamentos" filtros={filtros} x={x} />)}
        <ImportarExtrato contas={contas} cartoes={cartoes} categorias={categorias} />
        <NovoLancamento />
      </Topo>
      <Filtros mes={mes} periodo={periodo} atuais={filtros} contas={contas} cartoes={cartoes} categorias={categorias} />

      {lista.length === 0 ? (
        <section className="folha">
          {comFiltro
            ? <Vazio centro titulo={t('Nada encontrado')}>{filtros.busca ? t('Nenhum lançamento com “{busca}”.', { busca: filtros.busca }) : t('Nenhum lançamento com esses filtros.')}</Vazio>
            : <Vazio centro titulo={periodo ? t('Nenhum lançamento no período') : t('Nenhum lançamento em {mes}', { mes: nomeDoMes(mes) })}><p>{t('Registre um gasto ou uma entrada, ou traga o extrato do banco de uma vez.')}</p><NovoLancamento suave rotulo={t('Novo lançamento')} /></Vazio>}
        </section>
      ) : (
        <>
          <p className="legenda">
            <span>{lista.length === 1 ? t('1 lançamento') : t('{n} lançamentos', { n: lista.length })}{filtros.busca && ` ${t('em todos os meses')}`}</span>
            <span>{t('Entradas')} <strong className="num">{formatar(entradas)}</strong></span>
            <span>{t('Gastos')} <strong className="num">{formatar(gastos)}</strong></span>
          </p>
          <section className="folha dias">
          {[...dias].map(([dia, itens]) => {
            const total = itens.reduce((s, l) => s + efeito(l), 0);
            return (
              <section key={dia} className="dia-grupo">
                <header>
                  <h2>{Math.abs(diasEntre(agora, dia)) <= 1 ? maiuscula(distancia(dia, agora)) : maiuscula(diaDaSemana(dia))}<small>{diaPorExtenso(dia, agora)}</small></h2>
                  {itens.length > 1 && total !== 0 && <span className="num">{comSinal(total)}</span>}
                </header>
                <ul className="lista">{itens.map((l) => <Linha key={l.id} l={l} hoje={agora} />)}</ul>
              </section>
            );
          })}
          </section>
        </>
      )}
    </>
  );
}
