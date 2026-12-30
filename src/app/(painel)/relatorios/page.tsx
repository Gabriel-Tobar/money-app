import { Download } from 'lucide-react';
import Link from 'next/link';
import * as c from '@/banco/consultas';
import { BarrasDeCategoria } from '@/componentes/barras';
import { Colunas, Grafico, Linhas } from '@/componentes/graficos';
import { Folha, Topo, Valor, Vazio } from '@/componentes/pagina';
import { Selo } from '@/componentes/icone';
import { fimDoMes, hoje, inicioDoMes, maiuscula, mesDe, somarMes } from '@/lib/datas';
import { lerTexto, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Relatórios');

export default async function Relatorios({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const x = await textos();
  const { t, dado, formatar, porcento, nomeDoMes } = x;
  const agora = hoje();
  const mesAtual = mesDe(agora);
  const periodo = lerTexto((await searchParams).periodo) || '6';
  const deMes = periodo === 'ano' ? `${agora.slice(0, 4)}-01` : somarMes(mesAtual, -((({ '3': 3, '12': 12 })[periodo] ?? 6) - 1));
  const [de, ate] = [inicioDoMes(deMes), fimDoMes(mesAtual)];

  const serie = c.mesAMes(u.id, deMes, mesAtual, agora);
  const saldos = c.saldoMesAMes(u.id, deMes, mesAtual, agora);
  const entradas = serie.reduce((s, m) => s + m.entradas, 0);
  const saidas = serie.reduce((s, m) => s + m.saidas, 0);
  // Mês sem nenhum movimento antes do primeiro lançamento não entra na média.
  const primeiro = c.primeiroMes(u.id);
  const mesesComUso = serie.filter((m) => primeiro && m.mes >= primeiro).length || 1;
  const gastos = c.porCategoria(u.id, de, ate, agora);
  const ganhos = c.porCategoria(u.id, de, ate, agora, 'entrada');
  const maiores = c.maioresGastos(u.id, de, ate, agora);
  const aba = (valor: string, nome: string) => <Link key={valor} href={`/relatorios?periodo=${valor}`} aria-current={periodo === valor ? 'page' : undefined}>{nome}</Link>;
  const series = [{ nome: t('Entradas'), cor: 'var(--entrada)' }, { nome: t('Gastos'), cor: 'var(--saida)' }];

  return (
    <>
      <Topo titulo={t('Relatórios')}>
        <nav className="segmentos" aria-label={t('Período')}>{[3, 6, 12].map((n) => aba(String(n), t('{n} meses', { n })))}{aba('ano', t('Este ano'))}</nav>
        <a className="botao" href={`/exportar?formato=csv&de=${de}&ate=${ate}`} download><Download size={17} aria-hidden />{t('Baixar planilha')}</a>
      </Topo>
      {entradas === 0 && saidas === 0 ? (
        <section className="folha"><Vazio centro titulo={t('Sem dados no período')}>{t('Registre lançamentos ou escolha um período maior.')}</Vazio></section>
      ) : (
        <div className="grade">
          <div className="numeros c12">
            <section className="folha numero"><h2>{t('Entrou')}</h2><Valor>{formatar(entradas)}</Valor><small>{t('{valor} por mês', { valor: formatar(Math.round(entradas / mesesComUso)) })}</small></section>
            <section className="folha numero"><h2>{t('Gastou')}</h2><Valor>{formatar(saidas)}</Valor><small>{t('{valor} por mês', { valor: formatar(Math.round(saidas / mesesComUso)) })}</small></section>
            <section className="folha numero"><h2>{t('Sobrou')}</h2><Valor ruim={entradas < saidas}>{formatar(entradas - saidas)}</Valor><small>{entradas > 0 ? t('{parte} do que entrou', { parte: porcento((entradas - saidas) / entradas) }) : t('sem entradas no período')}</small></section>
          </div>
          <Grafico className="c7" titulo={t('Entradas e gastos')} detalhe={t('De {mes} até hoje', { mes: nomeDoMes(deMes) })} legenda={series}
            tabela={{ colunas: [t('Mês'), t('Entradas'), t('Gastos'), t('Sobrou')], linhas: serie.map((m) => [maiuscula(nomeDoMes(m.mes)), m.entradas, m.saidas, m.entradas - m.saidas]) }}>
            <Colunas series={series} saldo={t('Sobrou')} altura={260} dados={serie.map((m) => ({ rotulo: nomeDoMes(m.mes, 'curto'), titulo: maiuscula(nomeDoMes(m.mes)), valores: [m.entradas, m.saidas] }))} />
          </Grafico>
          <Grafico className="c5" titulo={t('Evolução do saldo')} detalhe={t('Soma das contas no fim de cada mês')} tabela={{ colunas: [t('Mês'), t('Saldo')], linhas: saldos.map((s) => [maiuscula(nomeDoMes(s.mes)), s.saldo]) }}>
            <Linhas altura={260} series={[{ nome: t('Saldo'), cor: 'var(--serie-saldo)', valores: saldos.map((s) => s.saldo), area: true }]} rotulos={saldos.map((s) => nomeDoMes(s.mes, 'curto'))} titulos={saldos.map((s) => (s.mes === mesAtual ? t('Hoje') : t('Fim de {mes}', { mes: nomeDoMes(s.mes) })))} />
          </Grafico>
          <Folha className="c6" titulo={t('Gastos por categoria')}>{gastos.length ? <BarrasDeCategoria itens={gastos} x={x} /> : <Vazio>{t('Nenhum gasto no período.')}</Vazio>}</Folha>
          <div className="pilha c6" style={{ gap: 16 }}>
            <Folha titulo={t('De onde veio')}>{ganhos.length ? <BarrasDeCategoria itens={ganhos} entradas x={x} /> : <Vazio>{t('Nenhuma entrada no período.')}</Vazio>}</Folha>
            <Folha titulo={t('Com o que mais gastou')}>
              <ul className="lista">
                {maiores.map((l) => (
                  <li key={l.descricao} className="linha">
                    <Selo icone={l.icone ?? 'etiqueta'} cor={l.cor ?? '#8a948f'} />
                    <div className="linha-texto"><strong>{dado(l.descricao)}</strong><small>{l.vezes === 1 ? t('uma vez') : t('{n} vezes, em média {valor}', { n: l.vezes, valor: formatar(Math.round(l.total / l.vezes)) })}</small></div>
                    <div className="linha-valor num">{formatar(l.total)}</div>
                  </li>
                ))}
              </ul>
            </Folha>
          </div>
        </div>
      )}
    </>
  );
}
