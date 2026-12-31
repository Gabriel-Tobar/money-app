import { enderecoDoSite, ESCOPO } from '@/lib/oauth';

/** Os endereços do OAuth deste Money. */
export function GET(pedido: Request) {
  const site = enderecoDoSite(pedido.headers);
  return Response.json({
    issuer: site,
    authorization_endpoint: `${site}/conectar`,
    token_endpoint: `${site}/oauth/token`,
    registration_endpoint: `${site}/oauth/registrar`,
    revocation_endpoint: `${site}/oauth/revogar`,
    scopes_supported: [ESCOPO],
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    revocation_endpoint_auth_methods_supported: ['none'],
    authorization_response_iss_parameter_supported: true,
  });
}
