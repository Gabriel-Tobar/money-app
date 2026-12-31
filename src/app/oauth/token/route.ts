import { codigoNosso, temSegredo } from '@/banco/chaves';
import { aceitarConvite, DURACAO_DO_ACESSO, renovarConexao } from '@/banco/conexoes';
import { gravarSemPagina, prepararBanco, prepararBancoAgora } from '@/lib/gravar';
import { enderecoDoSite, ESCOPO, recursoCerto, recusar, responder } from '@/lib/oauth';

/** Troca o convite aprovado, ou uma renovação, por códigos de acesso. */
export async function POST(pedido: Request) {
  const f = await pedido.formData().catch(() => null);
  const v = (nome: string) => { const x = f?.get(nome); return typeof x === 'string' && x.length < 6000 ? x : ''; };
  if (!v('client_id')) return recusar('invalid_client', 'Falta o client_id.', 401);
  if (!recursoCerto(v('resource') || null, enderecoDoSite(pedido.headers))) return recusar('invalid_target', 'O recurso é o endereço /mcp deste Money.');
  await prepararBanco();
  if (!temSegredo()) await prepararBancoAgora();
  if (!temSegredo()) return recusar('invalid_client', 'Registre o assistente primeiro.', 401);

  let codigos = null;
  if (v('grant_type') === 'authorization_code') {
    codigos = await gravarSemPagina(() => aceitarConvite(v('code'), v('client_id'), v('redirect_uri'), v('code_verifier')));
  } else if (v('grant_type') === 'refresh_token') {
    if (codigoNosso(v('refresh_token'))) {
      await prepararBancoAgora();
      codigos = await gravarSemPagina(() => renovarConexao(v('refresh_token'), v('client_id')));
    }
  } else return recusar('unsupported_grant_type', 'Use authorization_code ou refresh_token.');

  if (!codigos) return recusar('invalid_grant', 'O código venceu, já foi usado ou é de outro assistente. Conecte de novo.');
  return responder({ access_token: codigos.acesso, token_type: 'Bearer', expires_in: DURACAO_DO_ACESSO, refresh_token: codigos.renovacao, scope: ESCOPO });
}
