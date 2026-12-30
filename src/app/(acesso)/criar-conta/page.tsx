import { redirect } from 'next/navigation';
import { CriarConta } from '@/componentes/acesso';
import { titulo } from '@/lib/preferencias';
import { usuarioAtual } from '@/lib/sessao';

export const generateMetadata = titulo('Criar conta');

export default async function Pagina() {
  if (await usuarioAtual()) redirect('/inicio');
  return <CriarConta />;
}
