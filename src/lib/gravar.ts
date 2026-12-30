import { cookies } from 'next/headers';
import { NUVEM } from '@/banco/conexao';
import { guardiao } from '@/banco/nuvem';
import { tentar, type Resultado } from '@/lib/campos';

// Guarda por instantes a hora da última gravação, para a próxima página já mostrar o que foi salvo.
const COOKIE = 'money_gravou';

/** Antes de ler o banco. No computador não faz nada; na nuvem, garante que a cópia está em dia. */
export async function prepararBanco() {
  if (!NUVEM) return;
  const desde = Number((await cookies()).get(COOKIE)?.value) || 0;
  await guardiao.preparar(desde <= Date.now() + 5000 ? desde : 0);
}

/** Tudo que altera o banco passa por aqui. Não chame uma gravação dentro de outra. */
export async function gravar<T>(fn: () => T | Promise<T>): Promise<T> {
  if (!NUVEM) return fn();
  const r = await guardiao.gravar(fn);
  const jarra = await cookies();
  // Uma página, ao contrário de uma ação, não pode guardar cookie.
  try { jarra.set(COOKIE, String(Date.now()), { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 90 }); } catch {}
  return r;
}

export const salvar = (fn: () => Promise<Resultado> | Resultado): Promise<Resultado> => tentar(() => gravar(fn));
