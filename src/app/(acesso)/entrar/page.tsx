import { redirect } from 'next/navigation';
import { Entrar } from '@/componentes/acesso';
import { titulo } from '@/lib/preferencias';
import { usuarioAtual } from '@/lib/sessao';

export const generateMetadata = titulo('Entrar');

export default async function Pagina() {
  if (await usuarioAtual()) redirect('/inicio');
  return <Entrar />;
}
