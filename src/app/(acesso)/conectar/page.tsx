import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Autorizar } from '@/componentes/conectar';
import { conferirPedido, voltar } from '@/lib/conectar';
import { enderecoDoSite, recursoCerto, type Pedido } from '@/lib/oauth';
import { lerTexto, type Busca } from '@/lib/painel';
import { textos, titulo } from '@/lib/preferencias';
import { usuarioAtual } from '@/lib/sessao';

export const generateMetadata = titulo('Conectar');

/** Aonde o assistente manda a pessoa para ela dizer se ele pode usar o Money dela. */
export default async function Conectar({ searchParams }: { searchParams: Busca }) {
  const q = await searchParams;
  const { t } = await textos();
  const u = await usuarioAtual();
  const pedido: Pedido = { cliente: lerTexto(q.client_id), retorno: lerTexto(q.redirect_uri), desafio: lerTexto(q.code_challenge), estado: lerTexto(q.state) || null };
  const quem = await conferirPedido(pedido);
  // Sem saber quem pede, não dá para mandar a pessoa de volta: poderia ser um site qualquer.
  if (!quem) {
    return <><h1>{t('Este pedido não vale mais')}</h1><p>{t('Volte à conversa com o Muse e peça um link novo para conectar o Money.')}</p><p style={{ marginTop: 18 }}><Link className="botao" href="/inicio">{t('Abrir o Money')}</Link></p></>;
  }
  const site = enderecoDoSite(await headers());
  if (lerTexto(q.response_type) !== 'code') redirect(voltar(pedido, site, { error: 'unsupported_response_type' }));
  if (!recursoCerto(lerTexto(q.resource) || null, site)) redirect(voltar(pedido, site, { error: 'invalid_target' }));
  if (lerTexto(q.code_challenge_method) !== 'S256') redirect(voltar(pedido, site, { error: 'invalid_request' }));
  if (!u) {
    const volta = new URLSearchParams(Object.entries(q).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])));
    redirect(`/entrar?para=${encodeURIComponent(`/conectar?${volta}`)}`);
  }
  return <Autorizar pedido={pedido} nome={quem.nome} de={quem.de} email={u.email} />;
}
