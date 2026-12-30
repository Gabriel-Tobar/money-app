import { um } from '@/banco/conexao';
import type { Origem } from '@/banco/lancar';
import { diaValido } from '@/lib/datas';
import type { Chave, Troca } from '@/lib/idioma';

// As ações respondem com a chave do texto; quem traduz é a tela, no idioma de quem está usando.
export type Resultado<T = unknown> =
  | { ok: true; mensagem?: Chave; troca?: Troca; dados?: T }
  | { ok: false; erro: Chave; troca?: Troca; campo?: string };

export class ErroDeCampo extends Error {
  campo: string;
  chave: Chave;
  troca?: Troca;
  constructor(campo: string, chave: Chave, troca?: Troca) {
    super(chave);
    this.campo = campo;
    this.chave = chave;
    this.troca = troca;
  }
}

/** Transforma erro de preenchimento em resposta para o formulário; o resto segue como falha de verdade. */
export async function tentar<T>(fn: () => Promise<Resultado<T>> | Resultado<T>): Promise<Resultado<T>> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErroDeCampo) return { ok: false, erro: e.chave, troca: e.troca, campo: e.campo };
    throw e;
  }
}

export function texto(fd: FormData, campo: string, faltou: Chave, max = 80): string {
  const v = String(fd.get(campo) ?? '').replace(/\s+/g, ' ').trim();
  if (!v) throw new ErroDeCampo(campo, faltou);
  if (v.length > max) throw new ErroDeCampo(campo, 'Use no máximo {max} caracteres.', { max });
  return v;
}

export const textoOpcional = (fd: FormData, campo: string, max = 300) => String(fd.get(campo) ?? '').trim().slice(0, max) || null;

const LIMITE = 100_000_000_000; // R$ 1 bilhão

export function centavos(fd: FormData, campo: string, { zero = false, negativo = false, faltou = 'Informe o valor.' }: { zero?: boolean; negativo?: boolean; faltou?: Chave } = {}): number {
  const v = Number(fd.get(campo));
  if (!Number.isInteger(v) || Math.abs(v) > LIMITE) throw new ErroDeCampo(campo, 'Esse valor não é válido.');
  if ((v === 0 && !zero) || (v < 0 && !negativo)) throw new ErroDeCampo(campo, faltou);
  return v;
}

export function dia(fd: FormData, campo: string): string {
  const v = String(fd.get(campo) ?? '');
  if (!diaValido(v) || v < '1990-01-01' || v > '2100-12-31') throw new ErroDeCampo(campo, 'Escolha uma data válida.');
  return v;
}

export const diaOpcional = (fd: FormData, campo: string) => (fd.get(campo) ? dia(fd, campo) : null);

export function inteiro(fd: FormData, campo: string, min: number, max: number, mensagem: Chave): number {
  const v = Number(fd.get(campo));
  if (!Number.isInteger(v) || v < min || v > max) throw new ErroDeCampo(campo, mensagem);
  return v;
}

export function opcao<T extends string>(fd: FormData, campo: string, opcoes: readonly T[]): T {
  const v = String(fd.get(campo) ?? '') as T;
  if (!opcoes.includes(v)) throw new ErroDeCampo(campo, 'Escolha uma das opções.');
  return v;
}

type Tabela = 'contas' | 'cartoes' | 'categorias' | 'lancamentos' | 'recorrencias' | 'metas' | 'orcamentos';

/** Nada é lido ou alterado por id sem confirmar que pertence a quem está usando. */
export const pertence = (tabela: Tabela, id: number, usuarioId: number) =>
  Number.isInteger(id) && um(`SELECT 1 FROM ${tabela} WHERE id = ? AND usuario_id = ?`, id, usuarioId) !== undefined;

export function referencia(fd: FormData, campo: string, tabela: Tabela, usuarioId: number, faltou: Chave): number {
  const id = Number(fd.get(campo));
  if (!id || !pertence(tabela, id, usuarioId)) throw new ErroDeCampo(campo, faltou);
  return id;
}

export const referenciaOpcional = (fd: FormData, campo: string, tabela: Tabela, usuarioId: number) =>
  fd.get(campo) ? referencia(fd, campo, tabela, usuarioId, 'Essa opção não existe mais.') : null;

export function origem(fd: FormData, campo: string, usuarioId: number): Origem {
  const [qual, id] = String(fd.get(campo) ?? '').split(':');
  if (qual === 'conta' && pertence('contas', Number(id), usuarioId)) return { conta: Number(id) };
  if (qual === 'cartao' && pertence('cartoes', Number(id), usuarioId)) return { cartao: Number(id) };
  throw new ErroDeCampo(campo, 'Escolha uma conta ou cartão.');
}
