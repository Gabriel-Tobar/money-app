import { enderecoDoSite, ESCOPO } from '@/lib/oauth';

/** Onde o assistente descobre quem autoriza o acesso ao /mcp. */
export function GET(pedido: Request) {
  const site = enderecoDoSite(pedido.headers);
  return Response.json({ resource: `${site}/mcp`, resource_name: 'Money', authorization_servers: [site], scopes_supported: [ESCOPO], bearer_methods_supported: ['header'] });
}
