import type { Frequencia } from '../lib/recorrencia.ts';
import type { EstadoDaFatura } from '../lib/fatura.ts';

export type Usuario = { id: number; nome: string; email: string; criado_em: string; termos_aceitos_em: string };
export type TipoDeConta = 'corrente' | 'poupanca' | 'dinheiro' | 'investimento' | 'outra';
export type Conta = { id: number; nome: string; tipo: TipoDeConta; saldo_inicial: number; cor: string; somar: number; arquivada: number; saldo: number; usos: number };
export type Cartao = { id: number; nome: string; limite: number; dia_fechamento: number; dia_vencimento: number; cor: string; conta_id: number | null; arquivado: number; usado: number; usos: number };
export type Categoria = { id: number; nome: string; tipo: 'entrada' | 'saida'; icone: string; cor: string; usos: number };
export type TipoDeLancamento = 'entrada' | 'saida' | 'transferencia' | 'fatura';

export type Lancamento = {
  id: number;
  tipo: TipoDeLancamento;
  descricao: string;
  valor: number;
  data: string;
  pago_em: string | null;
  categoria_id: number | null;
  conta_id: number | null;
  conta_destino_id: number | null;
  cartao_id: number | null;
  fatura: string | null;
  recorrencia_id: number | null;
  parcela_grupo: string | null;
  parcela_num: number | null;
  parcela_total: number | null;
  observacao: string | null;
  categoria_nome: string | null;
  categoria_icone: string | null;
  categoria_cor: string | null;
  conta_nome: string | null;
  conta_destino_nome: string | null;
  cartao_nome: string | null;
};

export type Recorrencia = {
  id: number;
  tipo: 'entrada' | 'saida';
  descricao: string;
  valor: number;
  categoria_id: number | null;
  conta_id: number | null;
  cartao_id: number | null;
  frequencia: Frequencia;
  inicio: string;
  fim: string | null;
  ativa: number;
  gerado_ate: string | null;
  categoria_nome: string | null;
  categoria_icone: string | null;
  categoria_cor: string | null;
  origem_nome: string;
  proxima: string | null;
};

export type Fatura = {
  cartao_id: number;
  cartao_nome: string;
  cartao_cor: string;
  conta_id: number | null;
  fatura: string;
  total: number;
  pago: number;
  resta: number;
  fecha: string;
  vence: string;
  estado: EstadoDaFatura;
};

export type Orcamento = { id: number; categoria_id: number; nome: string; icone: string; cor: string; valor: number; gasto: number; previsto: number };
export type Meta = { id: number; nome: string; valor: number; prazo: string | null; icone: string; cor: string; criada_em: string; guardado: number };
export type TotalPorCategoria = { categoria_id: number | null; nome: string; icone: string; cor: string; total: number; quantidade: number };
export type TotalDoMes = { mes: string; entradas: number; saidas: number };
