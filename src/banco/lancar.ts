import { randomUUID } from 'node:crypto';
import { fimDoMes, mesDe, somarDias, somarMes, somarMeses } from '../lib/datas.ts';
import { dividir } from '../lib/dinheiro.ts';
import { faturaDaCompra } from '../lib/fatura.ts';
import { ocorrencias, type Frequencia } from '../lib/recorrencia.ts';
import { rodar, todos, transacao, um } from './conexao.ts';

/** Até onde as contas fixas são lançadas para a frente. */
export const MESES_A_FRENTE = 12;

export type Origem = { conta: number } | { cartao: number };

export type NovoLancamento = {
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number;
  data: string;
  pago: boolean;
  origem: Origem;
  categoriaId: number | null;
  observacao?: string | null;
  recorrenciaId?: number | null;
  parcela?: { grupo: string; num: number; total: number } | null;
  idExterno?: string | null;
};

const cicloDoCartao = (id: number) =>
  um<{ dia_fechamento: number; dia_vencimento: number }>('SELECT dia_fechamento, dia_vencimento FROM cartoes WHERE id = ?', id)!;

/** Compra no cartão conta no dia da compra; na conta, o dinheiro sai no dia (nunca no futuro). */
export const pagoEm = (l: { data: string; pago: boolean; origem: Origem }, hoje: string) =>
  'cartao' in l.origem ? l.data : l.pago ? (l.data < hoje ? l.data : hoje) : null;

export function inserir(usuarioId: number, l: NovoLancamento, hoje: string): number {
  const cartao = 'cartao' in l.origem ? l.origem.cartao : null;
  const conta = 'conta' in l.origem ? l.origem.conta : null;
  return rodar(
    `INSERT INTO lancamentos
      (usuario_id, tipo, descricao, valor, data, pago_em, categoria_id, conta_id, cartao_id, fatura, recorrencia_id, parcela_grupo, parcela_num, parcela_total, observacao, id_externo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (recorrencia_id, data) WHERE recorrencia_id IS NOT NULL DO NOTHING`,
    usuarioId, l.tipo, l.descricao, l.valor, l.data, pagoEm(l, hoje), l.categoriaId, conta, cartao,
    cartao ? faturaDaCompra(l.data, cicloDoCartao(cartao)) : null,
    l.recorrenciaId ?? null, l.parcela?.grupo ?? null, l.parcela?.num ?? null, l.parcela?.total ?? null,
    l.observacao || null, l.idExterno ?? null,
  ).id;
}

/** `valor` é o total da compra. No cartão, cada parcela cai na fatura seguinte à anterior. */
export function inserirParcelado(usuarioId: number, l: NovoLancamento, parcelas: number, hoje: string) {
  const grupo = randomUUID();
  transacao(() => {
    dividir(l.valor, parcelas).forEach((valor, i) => {
      const id = inserir(usuarioId, {
        ...l, valor, data: somarMeses(l.data, i), pago: l.pago && i === 0, parcela: { grupo, num: i + 1, total: parcelas },
      }, hoje);
      if ('cartao' in l.origem) {
        const primeira = faturaDaCompra(l.data, cicloDoCartao(l.origem.cartao));
        rodar('UPDATE lancamentos SET fatura = ? WHERE id = ?', somarMes(primeira, i), id);
      }
    });
  });
}

export type DadosDaRecorrencia = {
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number;
  categoriaId: number | null;
  origem: Origem;
  frequencia: Frequencia;
  inicio: string;
  fim: string | null;
};

type LinhaDaRecorrencia = {
  id: number; tipo: 'entrada' | 'saida'; descricao: string; valor: number; categoria_id: number | null;
  conta_id: number | null; cartao_id: number | null; frequencia: Frequencia; inicio: string; fim: string | null; gerado_ate: string | null;
};

/** Lança o que falta das contas fixas. Pode rodar quantas vezes quiser: nada sai repetido. */
const ateOnde = (hoje: string) => fimDoMes(somarMes(mesDe(hoje), MESES_A_FRENTE));

export const recorrenciasPorLancar = (usuarioId: number, hoje: string) => todos<LinhaDaRecorrencia>(
  'SELECT * FROM recorrencias WHERE usuario_id = ? AND ativa = 1 AND (gerado_ate IS NULL OR gerado_ate < ?)', usuarioId, ateOnde(hoje),
);

export function lancarRecorrencias(usuarioId: number, hoje: string, pagoAte: string | null = null) {
  const horizonte = ateOnde(hoje);
  const pendentes = recorrenciasPorLancar(usuarioId, hoje);
  if (!pendentes.length) return;
  transacao(() => {
    for (const r of pendentes) {
      for (const data of ocorrencias(r.inicio, r.frequencia, r.gerado_ate, horizonte, r.fim)) {
        inserir(usuarioId, {
          tipo: r.tipo, descricao: r.descricao, valor: r.valor, data, categoriaId: r.categoria_id, recorrenciaId: r.id,
          pago: pagoAte !== null && data <= pagoAte,
          origem: r.cartao_id ? { cartao: r.cartao_id } : { conta: r.conta_id! },
        }, hoje);
      }
      rodar('UPDATE recorrencias SET gerado_ate = ? WHERE id = ?', horizonte, r.id);
    }
  });
}

const colunasDaOrigem = (o: Origem) => ('conta' in o ? [o.conta, null] : [null, o.cartao]) as [number | null, number | null];

export function criarRecorrencia(usuarioId: number, d: DadosDaRecorrencia, hoje: string, jaPago: boolean) {
  transacao(() => {
    const [conta, cartao] = colunasDaOrigem(d.origem);
    rodar(
      'INSERT INTO recorrencias (usuario_id, tipo, descricao, valor, categoria_id, conta_id, cartao_id, frequencia, inicio, fim) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      usuarioId, d.tipo, d.descricao, d.valor, d.categoriaId, conta, cartao, d.frequencia, d.inicio, d.fim,
    );
    lancarRecorrencias(usuarioId, hoje, jaPago ? hoje : null);
  });
}

/** Apaga o que ainda não aconteceu; o histórico pago fica. */
function apagarFuturos(recorrenciaId: number, hoje: string) {
  rodar(
    'DELETE FROM lancamentos WHERE recorrencia_id = ? AND ((cartao_id IS NULL AND pago_em IS NULL AND data >= ?) OR (cartao_id IS NOT NULL AND data > ?))',
    recorrenciaId, hoje, hoje,
  );
}

/** Recomeça a lançar a partir de hoje, sem repetir uma ocorrência futura que já foi paga. */
function recomecar(usuarioId: number, id: number, hoje: string) {
  apagarFuturos(id, hoje);
  const { ultima } = um<{ ultima: string | null }>('SELECT MAX(data) AS ultima FROM lancamentos WHERE recorrencia_id = ? AND data >= ?', id, hoje)!;
  rodar('UPDATE recorrencias SET gerado_ate = ? WHERE id = ?', ultima ?? somarDias(hoje, -1), id);
  lancarRecorrencias(usuarioId, hoje);
}

export function editarRecorrencia(usuarioId: number, id: number, d: DadosDaRecorrencia, hoje: string) {
  transacao(() => {
    const [conta, cartao] = colunasDaOrigem(d.origem);
    rodar(
      'UPDATE recorrencias SET tipo = ?, descricao = ?, valor = ?, categoria_id = ?, conta_id = ?, cartao_id = ?, frequencia = ?, inicio = ?, fim = ? WHERE id = ? AND usuario_id = ?',
      d.tipo, d.descricao, d.valor, d.categoriaId, conta, cartao, d.frequencia, d.inicio, d.fim, id, usuarioId,
    );
    const { ativa } = um<{ ativa: number }>('SELECT ativa FROM recorrencias WHERE id = ?', id)!;
    if (ativa) recomecar(usuarioId, id, hoje);
  });
}

export function pausarRecorrencia(usuarioId: number, id: number, ativa: boolean, hoje: string) {
  transacao(() => {
    rodar('UPDATE recorrencias SET ativa = ? WHERE id = ? AND usuario_id = ?', ativa ? 1 : 0, id, usuarioId);
    if (ativa) recomecar(usuarioId, id, hoje);
    else apagarFuturos(id, hoje);
  });
}

export function apagarRecorrencia(usuarioId: number, id: number, hoje: string) {
  transacao(() => {
    apagarFuturos(id, hoje);
    rodar('DELETE FROM recorrencias WHERE id = ? AND usuario_id = ?', id, usuarioId);
  });
}
