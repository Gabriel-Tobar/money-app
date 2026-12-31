/** Os endereços para onde o convite pode voltar. Fora daqui, um site qualquer poderia se passar pelo Muse. */
const DO_MUSE = new Set(['agent.meta.ai', 'meta.ai', 'www.meta.ai', 'muse.ai', 'www.muse.ai']);
const DAQUI = new Set(['localhost', '127.0.0.1', '[::1]']);

export const ESCOPO = 'money';

/** `muse`: volta para a Meta. `computador`: um programa no computador da própria pessoa, como o Muse de terminal. */
export function deQuemE(retorno: string): 'muse' | 'computador' | null {
  if (retorno.length > 300 || !URL.canParse(retorno)) return null;
  const u = new URL(retorno);
  if (u.hash || u.username || u.password) return null;
  if (u.protocol === 'https:' && !u.port && DO_MUSE.has(u.hostname) && /\/oauth\/callback\/?$/.test(u.pathname)) return 'muse';
  if (u.protocol === 'http:' && DAQUI.has(u.hostname)) return 'computador';
  return null;
}

/** O endereço deste Money como quem pediu o vê, sem barra no fim. */
export function enderecoDoSite(h: Headers): string {
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto')?.split(',')[0] ?? (/^(localhost|127\.|\[)/.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}

export type Pedido = { cliente: string; retorno: string; desafio: string; estado: string | null };

/** O recurso é este Money? O padrão pede para conferir, mas nem todo assistente informa. */
export const recursoCerto = (recurso: string | null, site: string) => !recurso || [site, `${site}/`, `${site}/mcp`, `${site}/mcp/`].includes(recurso);

/** Depois do login, só se volta para a página de autorização. Qualquer outro endereço é ignorado. */
export const voltaValida = (para: unknown): string | null => (typeof para === 'string' && para.length < 4000 && /^\/conectar\?[^\\\s]+$/.test(para) ? para : null);

const SEM_GUARDAR = { 'Cache-Control': 'no-store', Pragma: 'no-cache' };
export const responder = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: SEM_GUARDAR });
export const recusar = (erro: string, detalhe: string, status = 400) => responder({ error: erro, error_description: detalhe }, status);
