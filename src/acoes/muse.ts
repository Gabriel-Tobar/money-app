'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { conexoes, criarConvite, desligarConexao } from '@/banco/conexoes';
import type { Resultado } from '@/lib/campos';
import { conferirPedido, voltar } from '@/lib/conectar';
import { salvar } from '@/lib/gravar';
import { enderecoDoSite, type Pedido } from '@/lib/oauth';
import { exigirUsuario } from '@/lib/sessao';

/** A pessoa respondeu ao pedido do assistente. Devolve o endereço para onde o navegador volta. */
export async function responderPedido(p: Pedido, resposta: 'anotar' | 'ver' | 'nao'): Promise<Resultado<string>> {
  const u = await exigirUsuario();
  const quem = await conferirPedido(p);
  if (!quem) return { ok: false, erro: 'Este pedido não vale mais. Peça um link novo ao Muse.' };
  const site = enderecoDoSite(await headers());
  if (resposta !== 'anotar' && resposta !== 'ver') return { ok: true, dados: voltar(p, site, { error: 'access_denied' }) };
  const code = criarConvite({ usuario: u.id, anotar: resposta === 'anotar', nome: quem.nome, cliente: p.cliente, retorno: p.retorno, desafio: p.desafio });
  return { ok: true, dados: voltar(p, site, { code }) };
}

export async function desconectar(id: number): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    const nome = conexoes(u.id).find((c) => c.id === id)?.nome;
    desligarConexao(u.id, id);
    revalidatePath('/configuracoes');
    return { ok: true, mensagem: '{nome} desconectado.', troca: { nome: nome ?? 'Muse' } };
  });
}
