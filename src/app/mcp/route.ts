import { createMcpHandler } from '@modelcontextprotocol/server';
import { escolhas } from '@/banco/aparelhos';
import { codigoNosso } from '@/banco/chaves';
import { abrirAcesso, type Acesso } from '@/banco/conexoes';
import { avisar } from '@/lib/avisar';
import { hoje } from '@/lib/datas';
import { gravarSemPagina, prepararBanco, prepararBancoAgora } from '@/lib/gravar';
import { avisoDoGasto } from '@/lib/notificacoes';
import { enderecoDoSite, ESCOPO } from '@/lib/oauth';
import { criarServidor } from '@/muse/servidor';

// Um assistente em laço gastaria a cota de leituras do banco, que é de todo mundo.
const POR_MINUTO = 60;
const guarda = globalThis as typeof globalThis & { __pedidosDoMuse?: Map<number, { minuto: number; n: number }> };
const pedidos = (guarda.__pedidosDoMuse ??= new Map());
function demais(conexao: number): boolean {
  const minuto = Math.floor(Date.now() / 60_000);
  const p = pedidos.get(conexao);
  const n = p?.minuto === minuto ? p.n + 1 : 1;
  pedidos.set(conexao, { minuto, n });
  return n > POR_MINUTO;
}

/** De quem é o código. Só procura no banco um código que este Money assinou. */
async function acessoDoPedido(h: Headers): Promise<{ codigo: string; acesso: Acesso } | null> {
  const codigo = /^Bearer ([\w.-]{40,200})$/i.exec(h.get('authorization') ?? '')?.[1];
  if (!codigo) return null;
  await prepararBanco();
  if (!codigoNosso(codigo)) return null;
  let acesso = abrirAcesso(codigo);
  if (!acesso) {
    // Acabou de ser criado por outro servidor, talvez.
    await prepararBancoAgora();
    acesso = abrirAcesso(codigo);
  }
  return acesso && { codigo, acesso };
}

const tratador = createMcpHandler(({ authInfo }) => {
  const { codigo, acesso } = authInfo!.extra as { codigo: string; acesso: Acesso };
  return criarServidor(acesso, {
    // Cada ferramenta parte do banco mais novo e confere se a pessoa não desligou o Muse nesse meio-tempo.
    async conferir() {
      await prepararBancoAgora();
      return abrirAcesso(codigo);
    },
    gravar: gravarSemPagina,
    avisar(usuarioId, gasto) {
      if (escolhas(usuarioId).gastos) avisar(usuarioId, (x) => avisoDoGasto(x, usuarioId, gasto, hoje()));
    },
  });
}, { onerror: (e) => console.error('MCP:', e.message) });

async function atender(pedido: Request) {
  if (Number(pedido.headers.get('content-length') ?? 0) > 100_000) return new Response(null, { status: 413 });
  const quem = await acessoDoPedido(pedido.headers);
  if (!quem) {
    const onde = `${enderecoDoSite(pedido.headers)}/.well-known/oauth-protected-resource/mcp`;
    const motivo = pedido.headers.has('authorization') ? 'error="invalid_token", ' : '';
    return Response.json({ error: 'invalid_token' }, { status: 401, headers: { 'WWW-Authenticate': `Bearer ${motivo}resource_metadata="${onde}", scope="${ESCOPO}"`, 'Cache-Control': 'no-store' } });
  }
  if (demais(quem.acesso.conexao)) return new Response(null, { status: 429, headers: { 'Retry-After': '60' } });
  return tratador.fetch(pedido, { authInfo: { token: quem.codigo, clientId: String(quem.acesso.conexao), scopes: [ESCOPO], extra: quem } });
}

export { atender as DELETE, atender as GET, atender as POST };
