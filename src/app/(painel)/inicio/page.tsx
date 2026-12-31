import { Check } from 'lucide-react';
import Link from 'next/link';
import * as c from '@/banco/consultas';
import { BarrasDeCategoria } from '@/componentes/barras';
import { Faixa } from '@/componentes/faixa';
import { PagarFatura } from '@/componentes/faturas';
import { Colunas, Grafico, Linhas } from '@/componentes/graficos';
import { Selo } from '@/componentes/icone';
import { NovoLancamento } from '@/componentes/lancamento';
import { LimiteDoMes } from '@/componentes/limite';
import { Linha } from '@/componentes/linha';
import { ConviteDeNotificacoes } from '@/componentes/notificacoes';
import { Folha, Medidor, Topo, Valor, Vazio } from '@/componentes/pagina';
import { SeletorDePeriodo } from '@/componentes/periodo';
import { aparelhoAtual } from '@/lib/aparelho';
import { fimDoMes, hoje, maiuscula, mesDe, somarDias, somarMes } from '@/lib/datas';
import type { Textos } from '@/lib/idioma';
import { endereco, lerTexto, type Busca } from '@/lib/painel';
import { lerPeriodo, periodoAnterior } from '@/lib/periodo';
import { textos } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';
import { tomDoOrcamento } from '@/lib/tom';

export const metadata = { title: { absolute: 'Money' } };

export default async function Inicio({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const x = await textos();
  const { t, dado, formatar, compacto, porcento, nomeDoMes, diaCurto, diaPorExtenso, distancia, diaDaSemana } = x;
  const agora = hoje();
  const q = await searchParams;
  const periodo = lerPeriodo({ dias: lerTexto(q.dias), de: lerTexto(q.de), ate: lerTexto(q.ate) }, agora);
  const { de, ate } = periodo;
  const antes = periodoAnterior(periodo, agora);
  const passou = ate < agora;
  // Até onde vai a previsão: o fim do mês, ou o fim do período quando ele entra no futuro.
  const horizonte = ate > agora ? ate : fimDoMes(mesDe(agora));

  const resumo = c.resumo(u.id, de, ate, agora);
  const passado = c.resumo(u.id, antes.de, antes.ate, agora);
  const lista = c.contas(u.id, passou ? ate : agora);
  const previsao = c.previsao(u.id, horizonte, agora);
  const metas = c.metas(u.id);
  const mes = mesDe(ate);
  const orcamentos = c.orcamentos(u.id, mes, agora);
  const cartoes = c.cartoes(u.id, agora);
  const novato = c.quantosLancamentos(u.id) === 0;

  const ultimoMes = mes > mesDe(agora) ? mesDe(agora) : mes;
  const seis = c.mesAMes(u.id, somarMes(ultimoMes, -5), ultimoMes, agora);
  const [ritmo, ritmoAnterior] = [c.ritmo(u.id, de, ate, agora), c.ritmo(u.id, antes.de, somarDias(de, -1), agora)];
  const dias = Array.from({ length: antes.tamanho }, (_, i) => somarDias(de, i));
  const categorias = c.porCategoria(u.id, de, ate, agora);
  const recentes = c.lancamentos(u.id, { de, ate: passou ? ate : agora }, 6);

  const limite = somarDias(agora, 15);
  const faturas = c.faturas(u.id, agora).filter((f) => f.resta > 0 && f.vence <= limite);
  const proximos = c.pendentes(u.id, limite);
  const contasDoCartao = c.contas(u.id, agora).map(({ id, nome }) => ({ id, nome }));

  const hora = new Date().getHours();
  const primeiroNome = u.nome.split(' ')[0];
  const saudacao = t(hora >= 5 && hora < 12 ? 'Bom dia, {nome}' : hora >= 12 && hora < 18 ? 'Boa tarde, {nome}' : 'Boa noite, {nome}', { nome: primeiroNome });
  const sobra = resumo.entradas - resumo.saidas;
  const [estePeriodo, oAnterior] = [t('Este período'), t('Período anterior')];
  const series = [{ nome: t('Entradas'), cor: 'var(--entrada)' }, { nome: t('Gastos'), cor: 'var(--saida)' }];

  return (
    <>
      <Faixa saudacao={saudacao} data={t('{semana}, {dia}', { semana: maiuscula(diaDaSemana(agora)), dia: diaPorExtenso(agora) })} />
      <Topo titulo={t('Início')}><SeletorDePeriodo periodo={periodo} caminho="/inicio" /><NovoLancamento /></Topo>
      {!(await aparelhoAtual(u.id)) && <ConviteDeNotificacoes />}
      {novato && <PrimeirosPassos temCartao={cartoes.length > 0} temLimite={orcamentos.length > 0} temMeta={metas.length > 0} saldoAjustado={c.saldoTotal(lista) !== 0} x={x} />}

      <div className="grade">
        <section className="saldo c5">
          <div>
            <p>{passou ? t('Saldo em {dia}', { dia: diaPorExtenso(ate, agora) }) : t('Saldo em contas hoje')}</p>
            <div className="valor">{formatar(c.saldoTotal(lista))}</div>
          </div>
          {passou ? (
            <dl>{lista.filter((k) => k.somar).slice(0, 3).map((k) => <div key={k.id}><dt>{dado(k.nome)}</dt><dd className="num">{formatar(k.saldo)}</dd></div>)}</dl>
          ) : (
            <dl>
              <div><dt>{t('Previsto em {dia}', { dia: diaCurto(horizonte) })}</dt><dd className="num">{formatar(previsao.previsto)}</dd></div>
              <div><dt>{t('Falta receber')}</dt><dd className="num">{formatar(previsao.aReceber)}</dd></div>
              <div><dt>{t('Falta pagar')}</dt><dd className="num">{formatar(previsao.aPagar)}</dd></div>
            </dl>
          )}
        </section>

        <div className="numeros c7">
          <Numero titulo={t('Entradas')} valor={resumo.entradas} antes={passado.entradas} dias={antes.tamanho} pendente={resumo.aReceber > 0 ? t('mais {valor} a receber', { valor: formatar(resumo.aReceber) }) : t('nada a receber no período')} subirEhBom x={x} />
          <Numero titulo={t('Gastos')} valor={resumo.saidas} antes={passado.saidas} dias={antes.tamanho} pendente={resumo.aPagar > 0 ? t('mais {valor} a pagar', { valor: formatar(resumo.aPagar) }) : t('nada a pagar no período')} x={x} />
          <section className="folha numero">
            <h2>{t('Sobrou no período')}</h2>
            <Valor ruim={sobra < 0}>{formatar(sobra)}</Valor>
            <small>{t('entradas menos gastos')}</small>
            <span className="variacao">{resumo.entradas > 0 ? t('{parte} do que entrou', { parte: porcento(sobra / resumo.entradas) }) : t('Sem entradas no período')}</span>
          </section>
        </div>

        {!novato && !passou && <LimiteDoMes usuarioId={u.id} hoje={agora} x={x} />}

        {!novato && <>
        <Grafico
          className="c7" titulo={t('Ritmo de gastos')} detalhe={t('Quanto já foi gasto, somando dia a dia')} traco
          legenda={[{ nome: estePeriodo, cor: 'var(--saida)' }, { nome: oAnterior, cor: 'var(--serie-apagada)' }]}
          tabela={{ colunas: [t('Dia'), estePeriodo, oAnterior], linhas: dias.map((dia, i) => [diaCurto(dia), ritmo[i] ?? '', ritmoAnterior[i] ?? '']) }}
        >
          <Linhas
            series={[{ nome: estePeriodo, cor: 'var(--saida)', valores: ritmo, area: true }, { nome: oAnterior, cor: 'var(--serie-apagada)', valores: ritmoAnterior }]}
            rotulos={dias.map(diaCurto)} titulos={dias.map((dia) => t('Até {dia}', { dia: diaPorExtenso(dia, agora) }))}
          />
        </Grafico>

        <Folha className="c5" titulo={t('Próximos vencimentos')} detalhe={t('Atrasados e os próximos 15 dias')} acao={<Link className="botao-texto" href="/vencimentos">{t('Ver todos')}</Link>}>
          {proximos.length + faturas.length === 0 ? <Vazio>{t('Nada para pagar ou receber nos próximos 15 dias.')}</Vazio> : (
            <ul className="lista">
              {[...faturas.map((f) => ({ data: f.vence, no: <PagarFatura key={`f${f.cartao_id}${f.fatura}`} fatura={f} contas={contasDoCartao} hoje={agora} emLinha /> })),
                ...proximos.map((l) => ({ data: l.data, no: <Linha key={l.id} l={l} hoje={agora} vencimento /> }))]
                .sort((a, b) => a.data.localeCompare(b.data)).slice(0, 5).map((v) => v.no)}
            </ul>
          )}
        </Folha>

        <Grafico
          className="c7" titulo={t('Entradas e gastos')} detalhe={t('Últimos seis meses')} legenda={series}
          tabela={{ colunas: [t('Mês'), t('Entradas'), t('Gastos'), t('Sobrou')], linhas: seis.map((m) => [maiuscula(nomeDoMes(m.mes)), m.entradas, m.saidas, m.entradas - m.saidas]) }}
        >
          <Colunas series={series} saldo={t('Sobrou')} dados={seis.map((m) => ({ rotulo: nomeDoMes(m.mes, 'curto'), titulo: maiuscula(nomeDoMes(m.mes)), valores: [m.entradas, m.saidas] }))} />
        </Grafico>

        <Folha className="c5" titulo={t('Para onde foi o dinheiro')} detalhe={t('Gastos por categoria')} acao={<Link className="botao-texto" href="/relatorios">{t('Ver relatórios')}</Link>}>
          {categorias.length === 0 ? <Vazio>{t('Nenhum gasto no período.')}</Vazio> : <BarrasDeCategoria itens={categorias} de={de} ate={ate} limite={5} x={x} />}
        </Folha>

        <Folha className="c4" titulo={t('Orçamento')} acao={<Link className="botao-texto" href="/orcamento">{t('Abrir')}</Link>}>
          {orcamentos.length === 0 ? <Vazio>{t('Defina um limite por categoria e acompanhe aqui.')}</Vazio> : (
            <div className="pilha" style={{ gap: 16 }}>
              {orcamentos.slice(0, 3).map((o) => (
                <div key={o.id} className="pilha" style={{ gap: 6 }}>
                  <div className="par"><span>{dado(o.nome)}</span><span className="num">{porcento(o.gasto / o.valor)}</span></div>
                  <Medidor valor={o.gasto} previsto={o.previsto} total={o.valor} tom={tomDoOrcamento(o.gasto, o.valor)} rotulo={dado(o.nome)} />
                  <div className="par leve"><span className="num">{formatar(o.gasto)}</span><span className="num">{t('de {valor}', { valor: formatar(o.valor) })}</span></div>
                </div>
              ))}
            </div>
          )}
        </Folha>

        <Folha className="c4" titulo={t('Cartões')} acao={<Link className="botao-texto" href="/cartoes">{t('Abrir')}</Link>}>
          {cartoes.length === 0 ? <Vazio>{t('Cadastre um cartão para acompanhar fatura e limite.')}</Vazio> : (
            <div className="pilha" style={{ gap: 18 }}>
              {cartoes.slice(0, 3).map((k) => {
                const aberta = c.faturas(u.id, agora).find((f) => f.cartao_id === k.id && f.resta > 0);
                return (
                  <div key={k.id} className="pilha" style={{ gap: 6 }}>
                    <div className="par"><span>{k.nome}</span><span className="num">{formatar(aberta?.resta ?? 0)}</span></div>
                    <Medidor valor={k.usado} total={k.limite} tom={k.usado > k.limite * 0.9 ? 'alerta' : undefined} rotulo={t('Limite usado em {nome}', { nome: k.nome })} />
                    <div className="par leve">
                      <span>{aberta ? t('Fatura vence {quando}', { quando: distancia(aberta.vence, agora) }) : t('Sem fatura em aberto')}</span>
                      <span className="num">{t('{valor} de limite', { valor: formatar(Math.max(0, k.limite - k.usado)) })}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Folha>

        <Folha className="c4" titulo={t('Metas')} acao={<Link className="botao-texto" href="/metas">{t('Abrir')}</Link>}>
          {metas.length === 0 ? <Vazio>{t('Crie uma meta para juntar com um objetivo claro.')}</Vazio> : (
            <div className="pilha" style={{ gap: 18 }}>
              {metas.slice(0, 3).map((m) => (
                <div key={m.id} className="linha" style={{ padding: 0, border: 0 }}>
                  <Selo icone={m.icone} cor={m.cor} />
                  <div className="pilha" style={{ gap: 6, flex: 1, minWidth: 0 }}>
                    <div className="par"><span>{m.nome}</span><span className="num">{porcento(Math.floor((m.guardado / m.valor) * 100) / 100)}</span></div>
                    <Medidor valor={m.guardado} total={m.valor} rotulo={m.nome} />
                    <div className="par leve"><span className="num">{formatar(m.guardado)}</span><span className="num">{t('de {valor}', { valor: compacto(m.valor) })}</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Folha>

        {recentes.length > 0 && (
          <Folha className="c12" titulo={t('Últimos lançamentos')} acao={<Link className="botao-texto" href={endereco('/lancamentos', { de, ate })}>{t('Ver todos')}</Link>}>
            <ul className="lista">{recentes.map((l) => <Linha key={l.id} l={l} hoje={agora} comData />)}</ul>
          </Folha>
        )}
        </>}
      </div>
    </>
  );
}

function Numero({ titulo, valor, antes, dias: n, pendente, subirEhBom, x: { t, rico, formatar, porcento } }: { titulo: string; valor: number; antes: number; dias: number; pendente: string; subirEhBom?: boolean; x: Textos }) {
  const diferenca = valor - antes;
  const bom = diferenca === 0 ? '' : diferenca > 0 === Boolean(subirEhBom) ? 'bom' : 'ruim';
  return (
    <section className="folha numero">
      <h2>{titulo}</h2>
      <Valor>{formatar(valor)}</Valor>
      <small>{pendente}</small>
      <span className="variacao">
        {antes === 0 ? t('Nada nos {n} dias anteriores', { n })
          : diferenca === 0 ? t('Igual aos {n} dias anteriores', { n })
          : rico('{mudanca} ante {valor} nos {n} dias anteriores', { mudanca: <b className={bom}>{diferenca > 0 ? '↑' : '↓'} {porcento(Math.abs(diferenca) / antes)}</b>, valor: formatar(antes), n })}
      </span>
    </section>
  );
}

function PrimeirosPassos({ temCartao, temLimite, temMeta, saldoAjustado, x: { t } }: { temCartao: boolean; temLimite: boolean; temMeta: boolean; saldoAjustado: boolean; x: Textos }) {
  const passo = (feito: boolean, titulo: string, texto: string, acao: React.ReactNode) => (
    <div className={`passo ${feito ? 'feito' : ''}`}><strong>{titulo}</strong><p>{texto}</p>{feito ? <span className="etiqueta" data-tom="bom"><Check size={13} aria-hidden />{t('Pronto')}</span> : acao}</div>
  );
  return (
    <section className="folha" style={{ marginBottom: 16 }}>
      <div className="folha-topo"><div><h2>{t('Comece por aqui')}</h2><p>{t('Com o primeiro lançamento, esta tela passa a mostrar gráficos, vencimentos e categorias.')}</p></div></div>
      <div className="passos">
        {passo(saldoAjustado, t('Diga quanto você tem'), t('Ajuste o saldo da sua conta para o valor de hoje.'), <Link className="botao botao-suave botao-p" href="/contas">{t('Ajustar saldo')}</Link>)}
        {passo(false, t('Registre um gasto'), t('Vale escrever como fala: mercado 52,90 ontem.'), <NovoLancamento suave rotulo={t('Lançar gasto')} />)}
        {passo(temCartao, t('Cadastre um cartão'), t('As compras vão sozinhas para a fatura certa.'), <Link className="botao botao-suave botao-p" href="/cartoes">{t('Adicionar cartão')}</Link>)}
        {passo(temLimite || temMeta, t('Planeje'), t('Limite o gasto por categoria ou crie uma meta.'), <Link className="botao botao-suave botao-p" href="/orcamento">{t('Definir limite')}</Link>)}
      </div>
    </section>
  );
}
