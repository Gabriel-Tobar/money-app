'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { rodar } from '@/banco/conexao';
import { aparelhoAtual } from '@/lib/aparelho';
import { gravar } from '@/lib/gravar';
import { ehIdioma } from '@/lib/idioma';
import type { Tema } from '@/lib/preferencias';
import { usuarioAtual } from '@/lib/sessao';

const UM_ANO = 60 * 60 * 24 * 365;

async function guardar(nome: string, valor: string) {
  (await cookies()).set(nome, valor, { sameSite: 'lax', path: '/', maxAge: UM_ANO, httpOnly: true });
  revalidatePath('/', 'layout');
}

export async function mudarTema(tema: Tema) {
  if (tema === 'claro' || tema === 'escuro') await guardar('money_tema', tema);
}

export async function mudarIdioma(idioma: string) {
  if (!ehIdioma(idioma)) return;
  // As notificações deste aparelho acompanham o idioma da tela.
  const u = await usuarioAtual();
  const aparelho = u && (await aparelhoAtual(u.id));
  if (aparelho && aparelho.idioma !== idioma) await gravar(() => rodar('UPDATE aparelhos SET idioma = ? WHERE id = ?', idioma, aparelho.id));
  await guardar('money_idioma', idioma);
}
