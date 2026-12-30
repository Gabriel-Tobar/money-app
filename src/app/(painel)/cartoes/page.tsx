import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import * as c from '@/banco/consultas';
import { EditarCartao, NovoCartao } from '@/componentes/cartoes';
import { PagarFatura } from '@/componentes/faturas';
import { NovoLancamento } from '@/componentes/lancamento';
import { Linha } from '@/componentes/linha';
import { Etiqueta, Medidor, Topo, Vazio } from '@/componentes/pagina';
import { hoje, maiuscula, mesValido, somarMes } from '@/lib/datas';
import { datasDaFatura, estadoDaFatura, faturaDaCompra } from '@/lib/fatura';
import { lerTexto, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';
import { ESTADOS } from '@/lib/tom';

export const generateMetadata = titulo('Cartões');

export default async function Cartoes({ searchParams }: { searchParams: Busca }) {
  const u = await exigirUsuario();
  const { t, formatar, porcento, nomeDoMes, diaPorExtenso } = await textos();
  const q = await searchParams;
  const agora = hoje();
  const cartoes = c.cartoes(u.id, agora, true);
  const contas = c.contas(u.id, agora).map(({ id, nome }) => ({ id, nome }));
  const cartao = cartoes.find((k) => String(k.id) === lerTexto(q.cartao)) ?? cartoes[0];

  if (!cartao) {
    return (
      <>
        <Topo titulo={t('Cartões')}><NovoCartao contas={contas} /></Topo>
        <section className="folha"><Vazio centro titulo={t('Nenhum cartão cadastrado')}><p>{t('Informe o dia de fechamento e o de vencimento. Cada compra, parcela e assinatura vai sozinha para a fatura certa.')}</p></Vazio></section>
      </>
    );
  }

  const faturas = c.faturas(u.id, agora).filter((f) => f.cartao_id === cartao.id);
  const corrente = faturaDaCompra(agora, cartao);
  const pedida = lerTexto(q.fatura);
  // Abre na mais antiga que ainda falta pagar; sem nenhuma, na que está recebendo compras.
  const mes = mesValido(pedida) ? pedida : (faturas.find((f) => f.resta > 0)?.fatura ?? corrente);
  const datas = datasDaFatura(mes, cartao);
  const fatura = faturas.find((f) => f.fatura === mes) ?? {
    cartao_id: cartao.id, cartao_nome: cartao.nome, cartao_cor: cartao.cor, conta_id: cartao.conta_id, fatura: mes, total: 0, pago: 0, resta: 0, ...datas, estado: estadoDaFatura(0, 0, datas, agora),
  };
  const itens = c.lancamentosDaFatura(u.id, cartao.id, mes);
  const para = (m: string) => `/cartoes?cartao=${cartao.id}&fatura=${m}`;
  const semMovimento = fatura.total === 0 && itens.length === 0;

  return (
    <>
      <Topo titulo={t('Cartões')}><NovoCartao contas={contas} />{!cartao.arquivado && <NovoLancamento inicial={{ tipo: 'saida', origem: `cartao:${cartao.id}` }} rotulo={t('Nova compra')} />}</Topo>
      <div className="grade">
        <div className="pilha c4" style={{ gap: 14 }}>
          {cartoes.map((k) => (
            <Link key={k.id} href={`/cartoes?cartao=${k.id}`} className="escolha-cartao" aria-current={k.id === cartao.id && cartoes.length > 1 ? 'true' : undefined} style={k.arquivado ? { opacity: 0.55 } : undefined}>
              <div className="plastico" style={{ background: `color-mix(in srgb, ${k.cor} 68%, #10231c)` }}>
                <strong>{k.nome}</strong>
                <div className="pilha" style={{ gap: 2 }}>
                  <small>{k.arquivado ? t('Arquivado') : t('Limite livre')}</small>
                  {!k.arquivado && <strong className="num">{formatar(Math.max(0, k.limite - k.usado))}</strong>}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="pilha c8" style={{ gap: 16 }}>
          <section className="folha">
            <div className="folha-topo">
              <div><h2>{cartao.nome}</h2><p>{t('Fecha dia {fecha}, vence dia {vence}', { fecha: cartao.dia_fechamento, vence: cartao.dia_vencimento })}</p></div>
              <EditarCartao cartao={cartao} contas={contas} />
            </div>
            <div className="pilha" style={{ gap: 7 }}>
              <div className="par"><span>{t('Limite usado')}</span><span className="num">{t('{parte} de {total}', { parte: formatar(cartao.usado), total: formatar(cartao.limite) })}</span></div>
              <Medidor valor={cartao.usado} total={cartao.limite} tom={cartao.usado > cartao.limite * 0.9 ? 'alerta' : undefined} rotulo={t('Limite usado')} />
              <div className="par leve"><span>{t('Inclui as parcelas que ainda vão vencer.')}</span><span>{cartao.limite > 0 && porcento(cartao.usado / cartao.limite)}</span></div>
            </div>
          </section>

          <section className="folha">
            <div className="folha-topo" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="navega-mes">
                <Link href={para(somarMes(mes, -1))} className="botao-icone" aria-label={t('Fatura anterior')}><ChevronLeft size={18} /></Link>
                <strong>{maiuscula(nomeDoMes(mes))}</strong>
                <Link href={para(somarMes(mes, 1))} className="botao-icone" aria-label={t('Próxima fatura')}><ChevronRight size={18} /></Link>
              </div>
              {!semMovimento && <Etiqueta tom={ESTADOS[fatura.estado].tom}>{mes > corrente ? t('Futura') : t(ESTADOS[fatura.estado].nome)}</Etiqueta>}
            </div>
            <div className="par" style={{ alignItems: 'end', flexWrap: 'wrap', marginBottom: 10 }}>
              <div className="numero">
                <span className="valor" style={{ fontSize: 32 }}>{formatar(fatura.total)}</span>
                <small>
                  {t(agora < fatura.fecha ? 'Fecha em {fecha}, vence em {vence}' : 'Fechou em {fecha}, vence em {vence}', { fecha: diaPorExtenso(fatura.fecha, agora), vence: diaPorExtenso(fatura.vence, agora) })}
                  {fatura.pago > 0 && fatura.resta > 0 && `. ${t('Falta pagar {valor}', { valor: formatar(fatura.resta) })}`}
                </small>
              </div>
              {fatura.resta > 0 && contas.length > 0 && mes <= corrente && <PagarFatura fatura={fatura} contas={contas} hoje={agora} />}
            </div>
            {itens.length === 0 ? <Vazio>{t('Nenhuma compra nesta fatura.')}</Vazio> : <ul className="lista">{itens.map((l) => <Linha key={l.id} l={l} hoje={agora} comData naFatura />)}</ul>}
          </section>
        </div>
      </div>
    </>
  );
}
