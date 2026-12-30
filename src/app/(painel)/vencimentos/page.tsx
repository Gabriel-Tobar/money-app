import type { ReactNode } from 'react';
import Link from 'next/link';
import * as c from '@/banco/consultas';
import { PagarFatura } from '@/componentes/faturas';
import { NovoLancamento } from '@/componentes/lancamento';
import { Linha } from '@/componentes/linha';
import { Folha, Topo, Vazio } from '@/componentes/pagina';
import { fimDoMes, hoje, maiuscula, mesDe, somarDias, somarMes } from '@/lib/datas';
import { lerTexto, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Vencimentos');

type Item = { data: string; valor: number; entra: boolean; no: ReactNode };

export default async function Vencimentos({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const { t, formatar, nomeDoMes } = await textos();
  const agora = hoje();
  const ver = lerTexto((await searchParams).ver);
  const fim = fimDoMes(somarMes(mesDe(agora), 1));
  const contas = c.contas(u.id, agora).map(({ id, nome }) => ({ id, nome }));

  const itens: Item[] = [
    ...c.pendentes(u.id, fim).map((l) => ({ data: l.data, valor: l.valor, entra: l.tipo === 'entrada', no: <Linha key={l.id} l={l} hoje={agora} vencimento /> })),
    ...c.faturas(u.id, agora).filter((f) => f.resta > 0 && f.vence <= fim).map((f) => ({
      data: f.vence, valor: f.resta, entra: false, no: <PagarFatura key={`f${f.cartao_id}-${f.fatura}`} fatura={f} contas={contas} hoje={agora} emLinha />,
    })),
  ].filter((i) => (ver === 'pagar' ? !i.entra : ver === 'receber' ? i.entra : true)).sort((a, b) => a.data.localeCompare(b.data));

  const semana = somarDias(agora, 7);
  const fimDesteMes = fimDoMes(mesDe(agora));
  const grupos = [
    { titulo: t('Em atraso'), itens: itens.filter((i) => i.data < agora) },
    { titulo: t('Hoje'), itens: itens.filter((i) => i.data === agora) },
    { titulo: t('Próximos 7 dias'), itens: itens.filter((i) => i.data > agora && i.data <= semana) },
    { titulo: t('Até o fim de {mes}', { mes: nomeDoMes(mesDe(agora), 'so-mes') }), itens: itens.filter((i) => i.data > semana && i.data <= fimDesteMes) },
    { titulo: maiuscula(nomeDoMes(mesDe(fim), 'longo')), itens: itens.filter((i) => i.data > semana && i.data > fimDesteMes) },
  ].filter((g) => g.itens.length > 0);
  const soma = (l: Item[], entra: boolean) => l.reduce((s, i) => s + (i.entra === entra ? i.valor : 0), 0);
  const totais = (l: Item[]) => [soma(l, false) > 0 && t('{valor} a pagar', { valor: formatar(soma(l, false)) }), soma(l, true) > 0 && t('{valor} a receber', { valor: formatar(soma(l, true)) })].filter(Boolean).join(', ');
  const aba = (valor: string, nome: string) => <Link href={valor ? `/vencimentos?ver=${valor}` : '/vencimentos'} aria-current={ver === valor ? 'page' : undefined}>{nome}</Link>;

  return (
    <>
      <Topo titulo={t('Vencimentos')}>
        <nav className="segmentos" aria-label={t('Mostrar')}>{aba('', t('Tudo'))}{aba('pagar', t('A pagar'))}{aba('receber', t('A receber'))}</nav>
        <NovoLancamento />
      </Topo>
      {grupos.length === 0 ? (
        <section className="folha"><Vazio centro titulo={t('Tudo em dia')}><p>{t('Contas com data futura, contas fixas e faturas de cartão aparecem aqui antes de vencer.')}</p><Link className="botao botao-suave botao-p" href="/contas-fixas">{t('Cadastrar conta fixa')}</Link></Vazio></section>
      ) : (
        <div className="pilha" style={{ gap: 16 }}>
          {grupos.map((g) => <Folha key={g.titulo} titulo={g.titulo} detalhe={totais(g.itens)}><ul className="lista">{g.itens.map((i) => i.no)}</ul></Folha>)}
        </div>
      )}
    </>
  );
}
