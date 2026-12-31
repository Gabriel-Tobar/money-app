import { diasEntre, fimDoMes, inicioDoMes, listaDeMeses, mesDe, somarDias, somarMes } from '../lib/datas.ts';
import { datasDaFatura, estadoDaFatura } from '../lib/fatura.ts';
import { normalizar } from '../lib/interpretar.ts';
import { situacaoDoMes, type SituacaoDoMes } from '../lib/mes.ts';
import { todos, um, type Param } from './conexao.ts';
import type { Cartao, Categoria, Conta, Fatura, Lancamento, Meta, Orcamento, Recorrencia, TotalDoMes, TotalPorCategoria } from './tipos.ts';

// Regras que valem para todas as somas do sistema:
// - Gasto: saídas, menos estornos no cartão. Pagar a fatura não é gasto (as compras já foram contadas).
// - Entrada: só o que entra em conta. Transferência entre contas não é gasto nem entrada.
// - Realizado: pago_em preenchido e que já chegou. O resto é previsto.
const GASTO = "CASE WHEN l.tipo = 'saida' THEN l.valor WHEN l.tipo = 'entrada' AND l.cartao_id IS NOT NULL THEN -l.valor ELSE 0 END";
const RECEITA = "CASE WHEN l.tipo = 'entrada' AND l.cartao_id IS NULL THEN l.valor ELSE 0 END";
const REALIZADO = '(l.pago_em IS NOT NULL AND l.pago_em <= ?)';

const LANCAMENTO = `
  SELECT l.id, l.tipo, l.descricao, l.valor, l.data, l.pago_em, l.categoria_id, l.conta_id, l.conta_destino_id, l.cartao_id, l.fatura,
         l.recorrencia_id, l.parcela_grupo, l.parcela_num, l.parcela_total, l.observacao,
         c.nome AS categoria_nome, c.icone AS categoria_icone, c.cor AS categoria_cor,
         co.nome AS conta_nome, cd.nome AS conta_destino_nome, ca.nome AS cartao_nome
  FROM lancamentos l
  LEFT JOIN categorias c ON c.id = l.categoria_id
  LEFT JOIN contas co ON co.id = l.conta_id
  LEFT JOIN contas cd ON cd.id = l.conta_destino_id
  LEFT JOIN cartoes ca ON ca.id = l.cartao_id`;

export type Filtros = { de?: string; ate?: string; busca?: string; tipo?: string; categoria?: string; origem?: string };

export function lancamentos(usuarioId: number, f: Filtros, limite = 1000): Lancamento[] {
  const onde = ['l.usuario_id = ?'];
  const p: Param[] = [usuarioId];
  if (f.de) { onde.push('l.data >= ?'); p.push(f.de); }
  if (f.ate) { onde.push('l.data <= ?'); p.push(f.ate); }
  if (f.tipo === 'pendente') onde.push('l.pago_em IS NULL');
  else if (f.tipo) { onde.push('l.tipo = ?'); p.push(f.tipo); }
  if (f.categoria === 'nenhuma') onde.push("l.categoria_id IS NULL AND l.tipo IN ('entrada','saida')");
  else if (f.categoria) { onde.push('l.categoria_id = ?'); p.push(Number(f.categoria) || 0); }
  if (f.origem) {
    const [qual, id] = f.origem.split(':');
    if (qual === 'cartao') { onde.push('l.cartao_id = ?'); p.push(Number(id) || 0); }
    else { onde.push('(l.conta_id = ? OR l.conta_destino_id = ?)'); p.push(Number(id) || 0, Number(id) || 0); }
  }
  const linhas = todos<Lancamento>(`${LANCAMENTO} WHERE ${onde.join(' AND ')} ORDER BY l.data DESC, l.id DESC ${f.busca ? '' : `LIMIT ${limite}`}`, ...p);
  if (!f.busca) return linhas;
  // Busca sem se importar com acentos, que o LIKE do SQLite não resolve.
  const termo = normalizar(f.busca);
  return linhas
    .filter((l) => [l.descricao, l.categoria_nome, l.observacao, l.conta_nome, l.cartao_nome].some((t) => t && normalizar(t).includes(termo)))
    .slice(0, limite);
}

export const lancamentosDaFatura = (usuarioId: number, cartaoId: number, fatura: string) =>
  todos<Lancamento>(`${LANCAMENTO} WHERE l.usuario_id = ? AND l.cartao_id = ? AND l.fatura = ? ORDER BY l.data DESC, l.id DESC`, usuarioId, cartaoId, fatura);

/** Contas com o saldo que tinham no fim do dia `ate`. */
export const contas = (usuarioId: number, ate: string, comArquivadas = false) =>
  todos<Conta>(
    `SELECT c.id, c.nome, c.tipo, c.saldo_inicial, c.cor, c.somar, c.arquivada,
        c.saldo_inicial
        + COALESCE((SELECT SUM(CASE WHEN l.tipo = 'entrada' THEN l.valor ELSE -l.valor END) FROM lancamentos l WHERE l.conta_id = c.id AND ${REALIZADO}), 0)
        + COALESCE((SELECT SUM(l.valor) FROM lancamentos l WHERE l.conta_destino_id = c.id AND ${REALIZADO}), 0) AS saldo,
        (SELECT COUNT(*) FROM lancamentos l WHERE l.conta_id = c.id OR l.conta_destino_id = c.id)
        + (SELECT COUNT(*) FROM recorrencias r WHERE r.conta_id = c.id) AS usos
     FROM contas c WHERE c.usuario_id = ? ${comArquivadas ? '' : 'AND c.arquivada = 0'} ORDER BY c.arquivada, c.id`,
    ate, ate, usuarioId,
  );

export const saldoTotal = (lista: Conta[]) => lista.reduce((s, c) => s + (c.somar && !c.arquivada ? c.saldo : 0), 0);

export const cartoes = (usuarioId: number, hoje: string, comArquivados = false) =>
  todos<Cartao>(
    `SELECT c.id, c.nome, c.limite, c.dia_fechamento, c.dia_vencimento, c.cor, c.conta_id, c.arquivado,
        COALESCE((SELECT SUM(CASE WHEN l.tipo = 'saida' THEN l.valor ELSE -l.valor END) FROM lancamentos l
                  WHERE l.cartao_id = c.id AND NOT (l.recorrencia_id IS NOT NULL AND l.data > ?)), 0) AS usado,
        (SELECT COUNT(*) FROM lancamentos l WHERE l.cartao_id = c.id) + (SELECT COUNT(*) FROM recorrencias r WHERE r.cartao_id = c.id) AS usos
     FROM cartoes c WHERE c.usuario_id = ? ${comArquivados ? '' : 'AND c.arquivado = 0'} ORDER BY c.arquivado, c.id`,
    hoje, usuarioId,
  );

export const categorias = (usuarioId: number) =>
  todos<Categoria>(
    `SELECT c.id, c.nome, c.tipo, c.icone, c.cor, (SELECT COUNT(*) FROM lancamentos l WHERE l.categoria_id = c.id) AS usos
     FROM categorias c WHERE c.usuario_id = ? ORDER BY c.nome COLLATE NOCASE`, usuarioId,
  );

/** Última categoria usada em cada descrição, para o lançamento rápido aprender com o uso. */
export function historicoDeCategorias(usuarioId: number): Record<string, number> {
  const linhas = todos<{ descricao: string; categoria_id: number }>(
    'SELECT descricao, categoria_id, MAX(id) FROM lancamentos WHERE usuario_id = ? AND categoria_id IS NOT NULL GROUP BY descricao ORDER BY MAX(id) DESC LIMIT 400', usuarioId,
  );
  const mapa: Record<string, number> = {};
  for (const l of linhas) mapa[normalizar(l.descricao)] ??= l.categoria_id;
  return mapa;
}

export type Resumo = { entradas: number; saidas: number; aReceber: number; aPagar: number };

export function resumo(usuarioId: number, de: string, ate: string, hoje: string): Resumo {
  return um<Resumo>(
    `SELECT COALESCE(SUM(CASE WHEN ${REALIZADO} THEN ${RECEITA} END), 0) AS entradas,
            COALESCE(SUM(CASE WHEN ${REALIZADO} THEN ${GASTO} END), 0) AS saidas,
            COALESCE(SUM(CASE WHEN NOT ${REALIZADO} OR l.pago_em IS NULL THEN ${RECEITA} END), 0) AS aReceber,
            COALESCE(SUM(CASE WHEN NOT ${REALIZADO} OR l.pago_em IS NULL THEN ${GASTO} END), 0) AS aPagar
     FROM lancamentos l WHERE l.usuario_id = ? AND l.data BETWEEN ? AND ?`,
    hoje, hoje, hoje, hoje, usuarioId, de, ate,
  )!;
}

export function mesAMes(usuarioId: number, deMes: string, ateMes: string, hoje: string): TotalDoMes[] {
  const linhas = todos<TotalDoMes>(
    `SELECT substr(l.data, 1, 7) AS mes, SUM(${RECEITA}) AS entradas, SUM(${GASTO}) AS saidas
     FROM lancamentos l WHERE l.usuario_id = ? AND l.data BETWEEN ? AND ? AND ${REALIZADO} GROUP BY 1`,
    usuarioId, inicioDoMes(deMes), fimDoMes(ateMes), hoje,
  );
  const mapa = new Map(linhas.map((l) => [l.mes, l]));
  return listaDeMeses(deMes, ateMes).map((mes) => mapa.get(mes) ?? { mes, entradas: 0, saidas: 0 });
}

/** Gasto acumulado dia a dia, de `de` até `ate` (ou até hoje, se o período ainda não acabou). */
export function ritmo(usuarioId: number, de: string, ate: string, hoje: string): number[] {
  const linhas = todos<{ dia: string; total: number }>(
    `SELECT l.data AS dia, SUM(${GASTO}) AS total FROM lancamentos l
     WHERE l.usuario_id = ? AND l.data BETWEEN ? AND ? AND ${REALIZADO} GROUP BY 1`,
    usuarioId, de, ate, hoje,
  );
  const porDia = new Map(linhas.map((l) => [l.dia, l.total]));
  let soma = 0;
  return Array.from({ length: Math.max(0, diasEntre(de, ate < hoje ? ate : hoje) + 1) }, (_, i) => (soma += porDia.get(somarDias(de, i)) ?? 0));
}

export function porCategoria(usuarioId: number, de: string, ate: string, hoje: string, tipo: 'entrada' | 'saida' = 'saida'): TotalPorCategoria[] {
  const medida = tipo === 'saida' ? GASTO : RECEITA;
  return todos<TotalPorCategoria>(
    `SELECT l.categoria_id, COALESCE(c.nome, 'Sem categoria') AS nome, COALESCE(c.icone, 'etiqueta') AS icone, COALESCE(c.cor, '#8a948f') AS cor,
            SUM(${medida}) AS total, COUNT(*) AS quantidade
     FROM lancamentos l LEFT JOIN categorias c ON c.id = l.categoria_id
     WHERE l.usuario_id = ? AND l.data BETWEEN ? AND ? AND ${REALIZADO} AND ${medida} <> 0
     GROUP BY l.categoria_id HAVING total > 0 ORDER BY total DESC`,
    usuarioId, de, ate, hoje,
  );
}

/** Gastos somados pela descrição: "Aluguel" aparece uma vez só, com o total e quantas vezes ocorreu. */
export const maioresGastos = (usuarioId: number, de: string, ate: string, hoje: string, limite = 7) =>
  todos<{ descricao: string; icone: string | null; cor: string | null; total: number; vezes: number }>(
    `SELECT l.descricao, c.icone, c.cor, SUM(${GASTO}) AS total, SUM(l.tipo = 'saida') AS vezes, MAX(l.id)
     FROM lancamentos l LEFT JOIN categorias c ON c.id = l.categoria_id
     WHERE l.usuario_id = ? AND l.data BETWEEN ? AND ? AND ${REALIZADO}
     GROUP BY l.descricao COLLATE NOCASE HAVING total > 0 ORDER BY total DESC LIMIT ${limite}`,
    usuarioId, de, ate, hoje,
  );

export function faturas(usuarioId: number, hoje: string): Fatura[] {
  const linhas = todos<{ cartao_id: number; cartao_nome: string; cartao_cor: string; conta_id: number | null; dia_fechamento: number; dia_vencimento: number; fatura: string; total: number; pago: number }>(
    `SELECT l.cartao_id, c.nome AS cartao_nome, c.cor AS cartao_cor, c.conta_id, c.dia_fechamento, c.dia_vencimento, l.fatura,
            SUM(CASE l.tipo WHEN 'saida' THEN l.valor WHEN 'entrada' THEN -l.valor ELSE 0 END) AS total,
            SUM(CASE l.tipo WHEN 'fatura' THEN l.valor ELSE 0 END) AS pago
     FROM lancamentos l JOIN cartoes c ON c.id = l.cartao_id
     WHERE l.usuario_id = ? GROUP BY l.cartao_id, l.fatura ORDER BY l.fatura, l.cartao_id`, usuarioId,
  );
  return linhas.map(({ dia_fechamento, dia_vencimento, ...f }) => {
    const datas = datasDaFatura(f.fatura, { dia_fechamento, dia_vencimento });
    return { ...f, ...datas, resta: Math.max(0, f.total - f.pago), estado: estadoDaFatura(f.total, f.pago, datas, hoje) };
  });
}

export const pendentes = (usuarioId: number, ate: string) =>
  todos<Lancamento>(`${LANCAMENTO} WHERE l.usuario_id = ? AND l.pago_em IS NULL AND l.data <= ? ORDER BY l.data, l.id`, usuarioId, ate);

export type Previsao = { saldo: number; aReceber: number; aPagar: number; previsto: number };

/** Saldo de hoje, mais o que falta entrar, menos o que falta sair (com as faturas) até o dia `ate`. */
export function previsao(usuarioId: number, ate: string, hoje: string): Previsao {
  const lista = contas(usuarioId, hoje);
  const soma = new Set(lista.filter((c) => c.somar).map((c) => c.id));
  const saldo = saldoTotal(lista);
  let aReceber = 0;
  let aPagar = 0;
  for (const l of pendentes(usuarioId, ate)) {
    const dentro = l.conta_id !== null && soma.has(l.conta_id);
    if (l.tipo === 'entrada') aReceber += dentro ? l.valor : 0;
    else if (l.tipo === 'transferencia') {
      const chega = l.conta_destino_id !== null && soma.has(l.conta_destino_id);
      if (dentro && !chega) aPagar += l.valor;
      if (!dentro && chega) aReceber += l.valor;
    } else aPagar += dentro ? l.valor : 0;
  }
  for (const f of faturas(usuarioId, hoje)) if (f.vence <= ate) aPagar += f.resta;
  return { saldo, aReceber, aPagar, previsto: saldo + aReceber - aPagar };
}

export const orcamentos = (usuarioId: number, mes: string, hoje: string) =>
  todos<Orcamento>(
    `SELECT o.id, o.categoria_id, c.nome, c.icone, c.cor, o.valor,
        COALESCE(SUM(CASE WHEN ${REALIZADO} THEN ${GASTO} END), 0) AS gasto,
        COALESCE(SUM(CASE WHEN l.id IS NOT NULL AND (l.pago_em IS NULL OR l.pago_em > ?) THEN ${GASTO} END), 0) AS previsto
     FROM orcamentos o JOIN categorias c ON c.id = o.categoria_id
     LEFT JOIN lancamentos l ON l.categoria_id = o.categoria_id AND l.data BETWEEN ? AND ?
     WHERE o.usuario_id = ? GROUP BY o.id ORDER BY CAST(COALESCE(SUM(CASE WHEN ${REALIZADO} THEN ${GASTO} END), 0) AS REAL) / o.valor DESC, c.nome`,
    hoje, hoje, inicioDoMes(mes), fimDoMes(mes), usuarioId, hoje,
  );

export const metas = (usuarioId: number) =>
  todos<Meta>(
    `SELECT m.id, m.nome, m.valor, m.prazo, m.icone, m.cor, m.criada_em, COALESCE((SELECT SUM(valor) FROM metas_movimentos WHERE meta_id = m.id), 0) AS guardado
     FROM metas m WHERE m.usuario_id = ? ORDER BY m.prazo IS NULL, m.prazo, m.id`, usuarioId,
  );

export const movimentosDasMetas = (usuarioId: number) =>
  todos<{ id: number; meta_id: number; valor: number; data: string }>(
    'SELECT v.id, v.meta_id, v.valor, v.data FROM metas_movimentos v JOIN metas m ON m.id = v.meta_id WHERE m.usuario_id = ? ORDER BY v.data DESC, v.id DESC', usuarioId,
  );

export const recorrencias = (usuarioId: number, hoje: string) =>
  todos<Recorrencia>(
    `SELECT r.id, r.tipo, r.descricao, r.valor, r.categoria_id, r.conta_id, r.cartao_id, r.frequencia, r.inicio, r.fim, r.ativa, r.gerado_ate,
        c.nome AS categoria_nome, c.icone AS categoria_icone, c.cor AS categoria_cor, COALESCE(co.nome, ca.nome) AS origem_nome,
        (SELECT MIN(l.data) FROM lancamentos l WHERE l.recorrencia_id = r.id AND l.data >= ? AND (l.pago_em IS NULL OR l.cartao_id IS NOT NULL)) AS proxima
     FROM recorrencias r
     LEFT JOIN categorias c ON c.id = r.categoria_id LEFT JOIN contas co ON co.id = r.conta_id LEFT JOIN cartoes ca ON ca.id = r.cartao_id
     WHERE r.usuario_id = ? ORDER BY r.ativa DESC, r.tipo DESC, r.valor DESC`, hoje, usuarioId,
  );

/** Saldo somado das contas no fim de cada mês (no mês atual, hoje). */
export function saldoMesAMes(usuarioId: number, deMes: string, ateMes: string, hoje: string): { mes: string; saldo: number }[] {
  return listaDeMeses(deMes, ateMes).map((mes) => {
    const fim = fimDoMes(mes);
    return { mes, saldo: saldoTotal(contas(usuarioId, fim < hoje ? fim : hoje)) };
  });
}

export const primeiroMes = (usuarioId: number) =>
  um<{ mes: string | null }>('SELECT substr(MIN(data), 1, 7) AS mes FROM lancamentos WHERE usuario_id = ?', usuarioId)?.mes ?? null;

export const mesAnterior = (mes: string) => somarMes(mes, -1);

export const quantosLancamentos = (usuarioId: number) =>
  um<{ n: number }>('SELECT COUNT(*) AS n FROM lancamentos WHERE usuario_id = ?', usuarioId)!.n;

export const limiteDoMes = (usuarioId: number) =>
  um<{ limite: number | null }>('SELECT limite_mensal AS limite FROM usuarios WHERE id = ?', usuarioId)?.limite ?? null;

/** Como o mês está em relação ao limite. null: a pessoa ainda não escolheu um. */
export function situacao(usuarioId: number, hoje: string): SituacaoDoMes | null {
  const limite = limiteDoMes(usuarioId);
  if (!limite) return null;
  const { saidas, aPagar } = resumo(usuarioId, inicioDoMes(mesDe(hoje)), fimDoMes(mesDe(hoje)), hoje);
  return situacaoDoMes(limite, saidas, aPagar, hoje);
}

/** De onde saiu o último gasto lançado, para já vir escolhido no próximo. */
export function origemPadrao(usuarioId: number): { conta: number } | { cartao: number } | null {
  const l = um<{ conta_id: number | null; cartao_id: number | null }>(
    `SELECT l.conta_id, l.cartao_id FROM lancamentos l LEFT JOIN contas c ON c.id = l.conta_id LEFT JOIN cartoes k ON k.id = l.cartao_id
     WHERE l.usuario_id = ? AND l.tipo = 'saida' AND l.recorrencia_id IS NULL AND COALESCE(c.arquivada, k.arquivado) = 0 ORDER BY l.id DESC LIMIT 1`, usuarioId,
  );
  return l ? (l.cartao_id ? { cartao: l.cartao_id } : { conta: l.conta_id! }) : null;
}
