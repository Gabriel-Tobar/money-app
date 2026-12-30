import { cookies } from 'next/headers';
import { cache } from 'react';
import { ehIdioma, textosDe, type Chave, type Idioma } from './idioma';

export type Tema = 'claro' | 'escuro';

/** Tema e idioma ficam em cookies: valem também no login, antes de saber quem está entrando. */
export const preferencias = cache(async (): Promise<{ tema: Tema; idioma: Idioma }> => {
  const c = await cookies();
  const idioma = c.get('money_idioma')?.value;
  return { tema: c.get('money_tema')?.value === 'escuro' ? 'escuro' : 'claro', idioma: ehIdioma(idioma) ? idioma : 'pt' };
});

/** Textos e formatos no idioma escolhido, para páginas e rotas. Nos componentes do navegador, use useTextos(). */
export const textos = async () => textosDe((await preferencias()).idioma);

export const titulo = (chave: Chave) => async () => ({ title: (await textos()).t(chave) });
