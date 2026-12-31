import { cartoes, faturas, pendentes, resumo, situacao } from '../banco/consultas.ts';
import { diaDoMes, fimDoMes, inicioDoMes, mesDe, numeroDaSemana, somarDias, somarMes } from './datas.ts';
import type { Textos } from './idioma/index.ts';
import type { SituacaoDoMes } from './mes.ts';

/** `tag`: uma notificação nova com a mesma tag entra no lugar da anterior, em vez de empilhar. */
export type Mensagem = { titulo: string; corpo: string; url: string; tag: string };

/** Quanto ainda dá para gastar, dito em uma ou duas frases. */
export function comoEstaOMes({ t, formatar }: Textos, s: SituacaoDoMes): string {
  if (s.estado === 'vermelho') return t('O mês chegou a {total} e o limite é {limite}.', { total: formatar(s.gasto), limite: formatar(s.limite) });
  if (s.resta < 0) return t('Com o que já está agendado, o mês passa {valor} do limite.', { valor: formatar(-s.resta) });
  if (s.resta === 0) return t('Com o que já está agendado, o limite do mês acabou.');
  const quanto = s.dias > 1
    ? t('Ainda pode gastar {valor} este mês, {dia} por dia.', { valor: formatar(s.resta), dia: formatar(s.porDia) })
    : t('Ainda pode gastar {valor} até o fim do mês.', { valor: formatar(s.resta) });
  return s.estado === 'otimo' ? `${t('Você está indo muito bem.')} ${quanto}` : s.estado === 'atencao' ? `${t('Vá com calma.')} ${quanto}` : quanto;
}

const semLimite = ({ t }: Textos) => t('Escolha um limite do mês para saber quanto ainda pode gastar.');

export function avisoDoGasto(x: Textos, usuarioId: number, gasto: { descricao: string; valor: number }, hoje: string): Mensagem {
  const s = situacao(usuarioId, hoje);
  const oGasto = `${x.dado(gasto.descricao)}, ${x.formatar(gasto.valor)}`;
  if (s?.estado === 'vermelho') return { titulo: x.t('Você está no vermelho'), corpo: `${oGasto}. ${comoEstaOMes(x, s)}`, url: '/orcamento', tag: 'gasto' };
  return { titulo: oGasto, corpo: s ? comoEstaOMes(x, s) : semLimite(x), url: s ? '/inicio' : '/orcamento', tag: 'gasto' };
}

export function avisoDeBoasVindas(x: Textos, usuarioId: number, hoje: string): Mensagem {
  const s = situacao(usuarioId, hoje);
  return { titulo: x.t('Notificações ligadas'), corpo: s ? comoEstaOMes(x, s) : semLimite(x), url: s ? '/inicio' : '/orcamento', tag: 'teste' };
}

/** O que venceu ontem, vence hoje ou vence amanhã. Mais que isso, a tela de Vencimentos mostra. */
export function avisoDasContas(x: Textos, usuarioId: number, hoje: string): Mensagem | null {
  const [ontem, amanha] = [somarDias(hoje, -1), somarDias(hoje, 1)];
  const { t, dado, formatar, distancia } = x;
  const itens = [
    ...faturas(usuarioId, hoje).filter((f) => f.resta > 0 && f.vence >= ontem && f.vence <= amanha).map((f) => ({ nome: f.cartao_nome, valor: f.resta, data: f.vence, cartao: true })),
    ...pendentes(usuarioId, amanha).filter((l) => l.tipo === 'saida' && l.data >= ontem).map((l) => ({ nome: dado(l.descricao), valor: l.valor, data: l.data, cartao: false })),
  ].sort((a, b) => a.data.localeCompare(b.data));
  if (!itens.length) return null;
  const url = itens.every((i) => i.cartao) ? '/cartoes' : '/vencimentos';
  if (itens.length > 1) {
    const lista = itens.slice(0, 3).map((i) => `${i.nome} ${formatar(i.valor)}`).join(', ');
    return { titulo: t('{n} contas para verificar', { n: itens.length }), corpo: itens.length > 3 ? t('{lista} e mais {n}.', { lista, n: itens.length - 3 }) : `${lista}.`, url, tag: 'contas' };
  }
  const [{ nome, valor, data, cartao }] = itens;
  const quando = distancia(data, hoje);
  const titulo = data < hoje
    ? (cartao ? t('A fatura do {nome} venceu {quando}', { nome, quando }) : t('{nome} venceu {quando}', { nome, quando }))
    : (cartao ? t('A fatura do {nome} vence {quando}', { nome, quando }) : t('{nome} vence {quando}', { nome, quando }));
  return { titulo, corpo: cartao ? t('São {valor}. Confira as compras do cartão antes de pagar.', { valor: formatar(valor) }) : t('São {valor}.', { valor: formatar(valor) }), url, tag: 'contas' };
}

const TITULOS = {
  otimo: 'Você está se saindo muito bem', bem: 'Você está no caminho certo', atencao: 'Vá com calma este mês', vermelho: 'Você está no vermelho',
} as const;

/** No primeiro dia, como fechou o mês que passou. Toda segunda, como vai este. */
export function avisoDoResumo(x: Textos, usuarioId: number, hoje: string): Mensagem | null {
  const { t, formatar, porcento, nomeDoMes } = x;
  const s = situacao(usuarioId, hoje);
  if (diaDoMes(hoje) === 1) {
    const passado = somarMes(mesDe(hoje), -1);
    const { saidas } = resumo(usuarioId, inicioDoMes(passado), fimDoMes(passado), hoje);
    const nomes = { mes: nomeDoMes(passado, 'so-mes'), valor: formatar(saidas) };
    if (!s) return saidas > 0 ? { titulo: t('Mês novo começando'), corpo: `${t('Em {mes}, você gastou {valor}.', nomes)} ${semLimite(x)}`, url: '/orcamento', tag: 'resumo' } : null;
    const antes = saidas <= 0 ? '' : saidas >= s.limite ? t('Em {mes}, você gastou {valor} e entrou no vermelho.', nomes) : t('Em {mes}, você gastou {valor}, dentro do limite.', nomes);
    if (s.resta <= 0) return { titulo: t('O mês já começa apertado'), corpo: comoEstaOMes(x, s), url: '/orcamento', tag: 'resumo' };
    return { titulo: t('Este mês você pode gastar {valor}', { valor: formatar(s.resta) }), corpo: antes || t('São {valor} por dia até o fim do mês.', { valor: formatar(s.porDia) }), url: '/inicio', tag: 'resumo' };
  }
  if (numeroDaSemana(hoje) !== 1 || !s) return null;
  const cheio = cartoes(usuarioId, hoje).filter((c) => c.limite > 0 && c.usado > c.limite * 0.9).sort((a, b) => b.usado / b.limite - a.usado / a.limite)[0];
  const cartao = cheio ? ` ${t('Verifique seus cartões: {nome} já usou {parte} do limite.', { nome: cheio.nome, parte: porcento(cheio.usado / cheio.limite) })}` : '';
  // O título já diz como a pessoa está; repetir no texto cansa.
  const corpo = comoEstaOMes(x, s.estado === 'otimo' || s.estado === 'atencao' ? { ...s, estado: 'bem' } : s);
  return { titulo: t(TITULOS[s.estado]), corpo: corpo + cartao, url: s.estado === 'vermelho' ? '/orcamento' : '/inicio', tag: 'resumo' };
}
