import { somarDias, somarMeses } from './datas.ts';

export type Frequencia = 'semanal' | 'mensal' | 'anual';

export function ocorrencia(inicio: string, frequencia: Frequencia, n: number): string {
  if (frequencia === 'semanal') return somarDias(inicio, 7 * n);
  return somarMeses(inicio, frequencia === 'anual' ? 12 * n : n);
}

/** Datas da recorrência depois de `apos` (exclusivo) e até `ate` (inclusivo). */
export function ocorrencias(inicio: string, frequencia: Frequencia, apos: string | null, ate: string, fim: string | null): string[] {
  const limite = fim && fim < ate ? fim : ate;
  const datas: string[] = [];
  for (let n = 0; ; n++) {
    const d = ocorrencia(inicio, frequencia, n);
    if (d > limite) return datas;
    if (!apos || d > apos) datas.push(d);
  }
}

/** Quanto uma recorrência pesa por mês, em centavos. */
export function pesoMensal(valor: number, frequencia: Frequencia): number {
  if (frequencia === 'semanal') return Math.round((valor * 52) / 12);
  return frequencia === 'anual' ? Math.round(valor / 12) : valor;
}
