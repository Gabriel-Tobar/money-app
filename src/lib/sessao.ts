import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { lancarRecorrencias, recorrenciasPorLancar } from '@/banco/lancar';
import { DURACAO_DA_SESSAO, usuarioDaSessao } from '@/banco/usuarios';
import { hoje } from '@/lib/datas';
import { gravar, prepararBanco } from '@/lib/gravar';

const COOKIE = 'money_sessao';

export const tokenAtual = async () => (await cookies()).get(COOKIE)?.value ?? null;

export const usuarioAtual = cache(async () => {
  const token = await tokenAtual();
  if (!token) return null;
  await prepararBanco();
  return usuarioDaSessao(token) ?? null;
});

/** Usada em toda página e toda ação do painel. Sem sessão válida, volta para o login. */
export const exigirUsuario = cache(async () => {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/entrar');
  if (recorrenciasPorLancar(usuario.id, hoje()).length) await gravar(() => lancarRecorrencias(usuario.id, hoje()));
  return usuario;
});

export async function guardarCookie(token: string) {
  const https = (await headers()).get('x-forwarded-proto') === 'https';
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: https, path: '/', maxAge: DURACAO_DA_SESSAO });
}

export const apagarCookie = async () => (await cookies()).delete(COOKIE);
