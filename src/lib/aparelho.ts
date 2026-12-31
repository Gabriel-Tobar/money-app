import { cookies } from 'next/headers';
import { aparelho } from '@/banco/aparelhos';

// Diz qual dos aparelhos da pessoa é este navegador, para ligar e desligar só ele.
const COOKIE = 'money_aparelho';
const UM_ANO = 60 * 60 * 24 * 365;

export const idDoAparelho = async () => Number((await cookies()).get(COOKIE)?.value) || null;

export async function aparelhoAtual(usuarioId: number) {
  const id = await idDoAparelho();
  return id ? aparelho(usuarioId, id) : null;
}

export async function lembrarAparelho(id: number) {
  (await cookies()).set(COOKIE, String(id), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: UM_ANO });
}
export const esquecerEsteAparelho = async () => (await cookies()).delete(COOKIE);
