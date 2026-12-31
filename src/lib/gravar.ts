import { cookies } from 'next/headers';
import { NUVEM } from '@/banco/conexao';
import { guardiao } from '@/banco/nuvem';
import { tentar, type Resultado } from '@/lib/campos';

// Lembra por instantes o número da última gravação da pessoa, para a próxima página já mostrar o que foi salvo.
const COOKIE = 'money_gravou';

/** Antes de ler o banco. No computador não faz nada; na nuvem, garante que a cópia está em dia. */
export async function prepararBanco() {
  if (!NUVEM) return;
  const minimo = Number((await cookies()).get(COOKIE)?.value) || 0;
  // O contador do SQLite tem 32 bits; acima disso não é um número nosso.
  await guardiao.preparar(minimo < 2 ** 32 ? minimo : 0);
}

/** Confere a cópia de novo, mesmo recente. Para quem não é uma página, como o Muse: não há cookie que diga o que ele acabou de salvar. */
export async function prepararBancoAgora() {
  if (NUVEM) await guardiao.preparar(0, 0);
}

/** Gravação que não vem de uma página: do Muse, da tarefa do dia ou depois da resposta. */
export const gravarSemPagina = async <T>(fn: () => T | Promise<T>): Promise<T> => (NUVEM ? guardiao.gravar(fn) : fn());

/** Tudo que altera o banco passa por aqui. Não chame uma gravação dentro de outra. */
export async function gravar<T>(fn: () => T | Promise<T>): Promise<T> {
  if (!NUVEM) return fn();
  const r = await guardiao.gravar(fn);
  const numero = guardiao.numero();
  const jarra = await cookies();
  // Uma página, ao contrário de uma ação, não pode guardar cookie.
  try { jarra.set(COOKIE, String(numero), { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 90 }); } catch {}
  return r;
}

export const salvar = (fn: () => Promise<Resultado> | Resultado): Promise<Resultado> => tentar(() => gravar(fn));
