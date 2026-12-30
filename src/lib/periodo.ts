import { diasEntre, diaValido, somarDias } from './datas.ts';

export const ATALHOS = [7, 30, 90] as const;
/** `dias` é o atalho em uso; fica nulo quando as datas foram escolhidas no calendário. */
export type Periodo = { de: string; ate: string; dias: number | null };

const MAIS_LONGO = 1830; // cinco anos

export function lerPeriodo(q: { dias?: string; de?: string; ate?: string }, hoje: string): Periodo {
  if (diaValido(q.de ?? '') && diaValido(q.ate ?? '')) {
    const [de, ate] = [q.de!, q.ate!].sort();
    return { de: diasEntre(de, ate) > MAIS_LONGO ? somarDias(ate, -MAIS_LONGO) : de, ate, dias: null };
  }
  const dias = ATALHOS.find((n) => String(n) === q.dias) ?? 30;
  return { de: somarDias(hoje, 1 - dias), ate: hoje, dias };
}

/**
 * O trecho de mesmo tamanho logo antes, para comparar. Se o período ainda está correndo,
 * vai só até o mesmo ponto: dez dias passados se comparam com os dez primeiros do anterior.
 */
export function periodoAnterior({ de, ate }: Periodo, hoje: string): { de: string; ate: string; tamanho: number } {
  const tamanho = diasEntre(de, ate) + 1;
  const passados = Math.max(0, diasEntre(de, ate < hoje ? ate : hoje) + 1);
  const inicio = somarDias(de, -tamanho);
  return { de: inicio, ate: somarDias(inicio, passados - 1), tamanho };
}
