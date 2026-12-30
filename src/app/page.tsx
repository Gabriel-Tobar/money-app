import { redirect } from 'next/navigation';
import { usuarioAtual } from '@/lib/sessao';

export default async function Porta() {
  redirect((await usuarioAtual()) ? '/inicio' : '/entrar');
}
