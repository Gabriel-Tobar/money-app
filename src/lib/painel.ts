import { hoje, mesDe, mesValido } from './datas';

export type Busca = Promise<Record<string, string | string[] | undefined>>;

export const lerTexto = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');
export const lerMes = (v: string | string[] | undefined) => (mesValido(lerTexto(v)) ? lerTexto(v) : mesDe(hoje()));

/** Monta um endereço trocando só os parâmetros informados; vazio remove. */
export function endereco(caminho: string, atuais: Record<string, string>, troca: Record<string, string> = {}): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...atuais, ...troca })) if (v) q.set(k, v);
  const texto = q.toString();
  return texto ? `${caminho}?${texto}` : caminho;
}
