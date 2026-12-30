import type { EstadoDaFatura } from './fatura';
import type { Chave } from './idioma';

export const tomDoOrcamento = (gasto: number, limite: number) => (gasto > limite ? 'erro' : gasto >= limite * 0.85 ? 'alerta' : undefined);

export const ESTADOS: Record<EstadoDaFatura, { nome: Chave; tom: 'bom' | 'alerta' | 'erro' | undefined }> = {
  aberta: { nome: 'Aberta', tom: undefined },
  fechada: { nome: 'Fechada', tom: 'alerta' },
  vencida: { nome: 'Vencida', tom: 'erro' },
  paga: { nome: 'Paga', tom: 'bom' },
};
