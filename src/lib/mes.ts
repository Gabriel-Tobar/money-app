import { diaDoMes, mesDe, quantosDias } from './datas.ts';

/** `vermelho`: o gasto chegou no limite. `atencao`: no ritmo que sobra, não chega bem ao fim do mês. */
export type Estado = 'otimo' | 'bem' | 'atencao' | 'vermelho';
export type SituacaoDoMes = {
  limite: number;
  gasto: number;
  /** Já agendado para este mês e ainda não pago. */
  previsto: number;
  /** Quanto ainda dá para gastar, já descontado o que está agendado. Negativo quando passou. */
  resta: number;
  /** Dias até o fim do mês, contando hoje. */
  dias: number;
  porDia: number;
  estado: Estado;
};

export function situacaoDoMes(limite: number, gasto: number, previsto: number, hoje: string): SituacaoDoMes {
  const noMes = quantosDias(mesDe(hoje));
  const dias = noMes - diaDoMes(hoje) + 1;
  const resta = limite - gasto - previsto;
  // Compara o que sobra por dia com a média que o limite dá. Assim, gastar muito no dia do aluguel não assusta,
  // e gastar tudo na primeira semana, sim.
  const folga = resta / dias / (limite / noMes);
  const estado = gasto >= limite ? 'vermelho' : folga < 0.5 ? 'atencao' : folga > 1 ? 'otimo' : 'bem';
  return { limite, gasto, previsto, resta, dias, porDia: Math.max(0, Math.floor(resta / dias)), estado };
}
