'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { ehIdioma } from '@/lib/idioma';
import type { Tema } from '@/lib/preferencias';

const UM_ANO = 60 * 60 * 24 * 365;

async function guardar(nome: string, valor: string) {
  (await cookies()).set(nome, valor, { sameSite: 'lax', path: '/', maxAge: UM_ANO, httpOnly: true });
  revalidatePath('/', 'layout');
}

export async function mudarTema(tema: Tema) {
  if (tema === 'claro' || tema === 'escuro') await guardar('money_tema', tema);
}

export async function mudarIdioma(idioma: string) {
  if (ehIdioma(idioma)) await guardar('money_idioma', idioma);
}
