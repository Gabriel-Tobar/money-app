import { criarSegredo, temSegredo } from '@/banco/chaves';
import { registrarCliente } from '@/banco/conexoes';
import { gravarSemPagina, prepararBanco } from '@/lib/gravar';
import { deQuemE, ESCOPO, recusar, responder } from '@/lib/oauth';

/** O assistente se apresenta antes de pedir acesso. Isso ainda não dá acesso a nada. */
export async function POST(pedido: Request) {
  const corpo = Number(pedido.headers.get('content-length') ?? 0) <= 10_000 ? await pedido.json().catch(() => null) : null;
  const retornos: unknown = corpo?.redirect_uris;
  if (!Array.isArray(retornos) || !retornos.length || retornos.length > 5) return recusar('invalid_redirect_uri', 'redirect_uris: informe de 1 a 5 endereços.');
  const estranho = retornos.find((r) => typeof r !== 'string' || !deQuemE(r));
  if (estranho !== undefined) {
    const onde = typeof estranho === 'string' && URL.canParse(estranho) ? new URL(estranho) : null;
    console.warn(`Registro recusado: retorno para ${onde ? onde.host + onde.pathname.slice(0, 80) : 'endereço ilegível'}`);
    return recusar('invalid_redirect_uri', 'Este Money só se conecta ao Muse.');
  }
  await prepararBanco();
  if (!temSegredo()) await gravarSemPagina(criarSegredo);
  const nome = String(corpo.client_name ?? 'Muse').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Muse';
  return responder({
    client_id: registrarCliente({ retornos, nome }), client_id_issued_at: Math.floor(Date.now() / 1000), client_name: nome, redirect_uris: retornos,
    grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: ESCOPO,
  }, 201);
}
