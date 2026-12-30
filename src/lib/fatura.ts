import { diaDoMes, diaNoMes, mesDe, somarMes } from './datas.ts';

// Uma fatura é identificada pelo mês em que vence ('AAAA-MM').
// Compras feitas no dia do fechamento já entram na fatura seguinte.

export type CicloDoCartao = { dia_fechamento: number; dia_vencimento: number };
export type EstadoDaFatura = 'aberta' | 'fechada' | 'vencida' | 'paga';

export function faturaDaCompra(data: string, c: CicloDoCartao): string {
  const mes = mesDe(data);
  const fechaNesteMes = diaDoMes(diaNoMes(mes, c.dia_fechamento));
  const mesDoFechamento = diaDoMes(data) < fechaNesteMes ? mes : somarMes(mes, 1);
  return c.dia_vencimento > c.dia_fechamento ? mesDoFechamento : somarMes(mesDoFechamento, 1);
}

export function datasDaFatura(fatura: string, c: CicloDoCartao): { fecha: string; vence: string } {
  const mesDoFechamento = c.dia_vencimento > c.dia_fechamento ? fatura : somarMes(fatura, -1);
  return { fecha: diaNoMes(mesDoFechamento, c.dia_fechamento), vence: diaNoMes(fatura, c.dia_vencimento) };
}

export function estadoDaFatura(total: number, pago: number, datas: { fecha: string; vence: string }, hoje: string): EstadoDaFatura {
  if (hoje < datas.fecha) return 'aberta';
  if (pago >= total) return 'paga';
  return hoje > datas.vence ? 'vencida' : 'fechada';
}
