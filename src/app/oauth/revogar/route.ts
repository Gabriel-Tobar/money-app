import { codigoNosso } from '@/banco/chaves';
import { desligarPeloCodigo } from '@/banco/conexoes';
import { gravarSemPagina, prepararBanco } from '@/lib/gravar';

/** O assistente foi desligado do lado dele. A resposta é a mesma para qualquer código, como o padrão pede. */
export async function POST(pedido: Request) {
  const codigo = (await pedido.formData().catch(() => null))?.get('token');
  await prepararBanco();
  if (typeof codigo === 'string' && codigoNosso(codigo)) await gravarSemPagina(() => desligarPeloCodigo(codigo));
  return new Response(null, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}
