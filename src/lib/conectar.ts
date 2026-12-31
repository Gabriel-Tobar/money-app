import { temSegredo } from '@/banco/chaves';
import { lerCliente } from '@/banco/conexoes';
import { prepararBanco, prepararBancoAgora } from './gravar';
import { deQuemE, type Pedido } from './oauth';

const DESAFIO = /^[\w-]{43}$/;

/** O assistente é um que este Money registrou, e o endereço de volta é um dos que ele informou? */
export async function conferirPedido(p: Pedido): Promise<{ nome: string; de: 'muse' | 'computador' } | null> {
  await prepararBanco();
  if (!temSegredo()) await prepararBancoAgora();
  const cliente = typeof p.cliente === 'string' && p.cliente.length < 4000 ? lerCliente(p.cliente) : null;
  if (!cliente?.retornos.includes(p.retorno) || !DESAFIO.test(p.desafio)) return null;
  const de = deQuemE(p.retorno);
  // O nome que o assistente se dá não prova quem ele é. O endereço de volta, sim.
  return de && { de, nome: de === 'muse' ? 'Muse' : cliente.nome };
}

/** O endereço de volta, com a resposta e de onde ela veio. */
export function voltar(p: Pedido, site: string, resposta: Record<string, string>): string {
  const u = new URL(p.retorno);
  for (const [nome, valor] of Object.entries({ ...resposta, ...(p.estado ? { state: p.estado } : {}), iss: site })) u.searchParams.set(nome, valor);
  return u.href;
}
