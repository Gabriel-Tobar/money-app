// Datas são sempre texto: dia 'AAAA-MM-DD' e mês 'AAAA-MM'. Assim não há fuso horário para errar.

export type Idioma = 'pt' | 'es' | 'en';

const MESES: Record<Idioma, string[]> = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
export const SEMANA: Record<Idioma, string[]> = {
  pt: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

const p2 = (n: number) => String(n).padStart(2, '0');
const emUtc = (dia: string) => new Date(`${dia}T00:00:00Z`);
const deUtc = (d: Date) => d.toISOString().slice(0, 10);

const daquiDe = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const hoje = () => daquiDe(new Date());
/** O dia, aqui, de uma hora guardada pelo banco, que usa UTC. */
export const diaDaHora = (utc: string) => daquiDe(new Date(`${utc.replace(' ', 'T')}Z`));

export const mesDe = (dia: string) => dia.slice(0, 7);
export const diaDoMes = (dia: string) => Number(dia.slice(8, 10));

export function diaValido(texto: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(texto) && !Number.isNaN(emUtc(texto).getTime()) && deUtc(emUtc(texto)) === texto;
}

export const mesValido = (texto: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(texto);

export function somarDias(dia: string, n: number): string {
  const d = emUtc(dia);
  d.setUTCDate(d.getUTCDate() + n);
  return deUtc(d);
}

export function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${p2((total % 12) + 1)}`;
}

export function quantosDias(mes: string): number {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Monta um dia do mês, recuando para o último dia quando o mês é mais curto (31 → 28/fev). */
export const diaNoMes = (mes: string, dia: number) => `${mes}-${p2(Math.min(dia, quantosDias(mes)))}`;

export const inicioDoMes = (mes: string) => `${mes}-01`;
export const fimDoMes = (mes: string) => diaNoMes(mes, 31);

export const somarMeses = (dia: string, n: number) => diaNoMes(somarMes(mesDe(dia), n), diaDoMes(dia));

export const diasEntre = (de: string, ate: string) => Math.round((emUtc(ate).getTime() - emUtc(de).getTime()) / 86_400_000);

export function mesesEntre(de: string, ate: string): number {
  const [a1, m1] = de.split('-').map(Number);
  const [a2, m2] = ate.split('-').map(Number);
  return (a2 - a1) * 12 + (m2 - m1);
}

export function listaDeMeses(de: string, ate: string): string[] {
  return Array.from({ length: Math.max(0, mesesEntre(de, ate) + 1) }, (_, i) => somarMes(de, i));
}

export function nomeDoMes(mes: string, estilo: 'longo' | 'curto' | 'so-mes' = 'longo', idioma: Idioma = 'pt'): string {
  const [a, m] = mes.split('-');
  const nome = MESES[idioma][Number(m) - 1];
  if (estilo === 'curto') return `${nome.slice(0, 3)}/${a.slice(2)}`;
  if (estilo === 'so-mes') return nome;
  return idioma === 'en' ? `${nome} ${a}` : `${nome} de ${a}`;
}

/** 5 de março (com o ano só quando não é o ano de referência). */
export function diaPorExtenso(dia: string, referencia?: string, idioma: Idioma = 'pt'): string {
  const [a, m, d] = dia.split('-');
  const mes = MESES[idioma][Number(m) - 1];
  const comAno = !(referencia && referencia.slice(0, 4) === a);
  if (idioma === 'en') return `${Number(d)} ${mes}${comAno ? ` ${a}` : ''}`;
  const texto = `${Number(d) === 1 && idioma === 'pt' ? '1º' : Number(d)} de ${mes}`;
  return comAno ? `${texto} de ${a}` : texto;
}

export function diaCurto(dia: string, idioma: Idioma = 'pt'): string {
  const [, m, d] = dia.split('-');
  return idioma === 'en' ? `${Number(d)} ${MESES.en[Number(m) - 1].slice(0, 3)}` : `${d}/${m}`;
}

export function diaCompleto(dia: string, idioma: Idioma = 'pt'): string {
  const [a, m, d] = dia.split('-');
  return idioma === 'en' ? `${diaCurto(dia, 'en')} ${a}` : `${d}/${m}/${a}`;
}

export const numeroDaSemana = (dia: string) => emUtc(dia).getUTCDay();
export const diaDaSemana = (dia: string, idioma: Idioma = 'pt') => SEMANA[idioma][numeroDaSemana(dia)];

/** hoje, ontem, amanhã, em 3 dias, há 5 dias */
export function distancia(dia: string, ref: string, idioma: Idioma = 'pt'): string {
  const n = diasEntre(ref, dia);
  if (Math.abs(n) <= 1) return { pt: ['ontem', 'hoje', 'amanhã'], es: ['ayer', 'hoy', 'mañana'], en: ['yesterday', 'today', 'tomorrow'] }[idioma][n + 1];
  if (idioma === 'en') return n > 0 ? `in ${n} days` : `${-n} days ago`;
  if (idioma === 'es') return n > 0 ? `en ${n} días` : `hace ${-n} días`;
  return n > 0 ? `em ${n} dias` : `há ${-n} dias`;
}

export const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
