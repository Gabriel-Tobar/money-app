import type { Idioma } from './datas.ts';

// Dinheiro é sempre um número inteiro de centavos. Nada de ponto flutuante nas somas.

// O dinheiro é sempre em reais; muda só a pontuação: 1.234,56 em português e espanhol, 1,234.56 em inglês.
const FORMATOS = Object.fromEntries((['pt', 'es', 'en'] as const).map((idioma) => {
  const local = idioma === 'en' ? 'en-US' : 'pt-BR';
  return [idioma, {
    real: new Intl.NumberFormat(local, { style: 'currency', currency: 'BRL' }),
    numero: new Intl.NumberFormat(local, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    inteiro: new Intl.NumberFormat(local, { maximumFractionDigits: 0 }),
    curto: new Intl.NumberFormat(local, { maximumFractionDigits: 1 }),
  }];
})) as Record<Idioma, Record<'real' | 'numero' | 'inteiro' | 'curto', Intl.NumberFormat>>;
const GRANDES: Record<Idioma, [string, string]> = { pt: [' mil', ' mi'], es: [' mil', ' M'], en: ['k', 'M'] };

const menos = (t: string) => t.replace('-', '−');

export const formatar = (centavos: number, idioma: Idioma = 'pt') => menos(FORMATOS[idioma].real.format(centavos / 100));
export const formatarNumero = (centavos: number, idioma: Idioma = 'pt') => menos(FORMATOS[idioma].numero.format(centavos / 100));
export const comSinal = (centavos: number, idioma: Idioma = 'pt') => (centavos > 0 ? '+' : '') + formatar(centavos, idioma);

/** Para eixos de gráfico: 0, 500, 2 mil, 1,5 mi */
export function compacto(centavos: number, idioma: Idioma = 'pt'): string {
  const v = centavos / 100;
  const abs = Math.abs(v);
  const [mil, milhao] = GRANDES[idioma];
  if (abs >= 1_000_000) return menos(FORMATOS[idioma].curto.format(v / 1_000_000)) + milhao;
  if (abs >= 1_000) return menos(FORMATOS[idioma].curto.format(v / 1_000)) + mil;
  return menos(FORMATOS[idioma].inteiro.format(v));
}

export const porcento = (fracao: number, idioma: Idioma = 'pt') => menos(`${FORMATOS[idioma].inteiro.format(fracao * 100)}%`);

/**
 * Lê valores escritos à brasileira ou em formato de extrato: "1.234,56", "1234.56", "R$ 50", "-12,5".
 * Devolve centavos, ou null quando não é um número.
 */
export function lerValor(texto: string): number | null {
  let t = texto.trim().replace(/\u2212/g, '-').replace(/r\$/i, '').replace(/\s/g, '');
  const negativo = /^-|^\(.*\)$|-$/.test(t);
  t = t.replace(/[()+-]/g, '');
  if (!/^\d[\d.,]*$/.test(t)) return null;
  const virgula = t.lastIndexOf(',');
  const ponto = t.lastIndexOf('.');
  if (virgula > ponto) t = t.replace(/\./g, '').replace(',', '.');
  else if (ponto > virgula && virgula >= 0) t = t.replace(/,/g, '');
  else if (ponto >= 0 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  const centavos = Math.round(n * 100);
  return negativo ? -centavos : centavos;
}

/** Divide um total em parcelas sem perder centavos: a sobra vai para as primeiras. */
export function dividir(total: number, partes: number): number[] {
  const base = Math.floor(total / partes);
  const sobra = total - base * partes;
  return Array.from({ length: partes }, (_, i) => base + (i < sobra ? 1 : 0));
}
