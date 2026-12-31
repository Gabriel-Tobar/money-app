import { redirect } from 'next/navigation';
import { CriarConta } from '@/componentes/acesso';
import { voltaValida } from '@/lib/oauth';
import type { Busca } from '@/lib/painel';
import { titulo } from '@/lib/preferencias';
import { usuarioAtual } from '@/lib/sessao';

export const generateMetadata = titulo('Criar conta');

export default async function Pagina({ searchParams }: { searchParams: Busca }) {
  const para = voltaValida((await searchParams).para);
  if (await usuarioAtual()) redirect(para ?? '/inicio');
  return <CriarConta para={para} />;
}
