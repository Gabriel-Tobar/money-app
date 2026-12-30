import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PASTA = path.join(process.cwd(), 'public', 'motion');
const TIPOS: Record<string, string> = {
  '.json': 'application/json', '.webm': 'video/webm', '.mp4': 'video/mp4', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
};

/**
 * A versão compilada só entrega de public/ o que já existia quando ela ligou.
 * Esta rota atende os arquivos colocados em public/motion depois disso, sem precisar reiniciar.
 */
export async function GET(pedido: Request, { params }: { params: Promise<{ arquivo: string[] }> }) {
  const caminho = path.join(PASTA, ...(await params).arquivo);
  const tipo = TIPOS[path.extname(caminho).toLowerCase()];
  if (!tipo || !caminho.startsWith(PASTA + path.sep)) return new Response(null, { status: 404 });
  const dados = await readFile(caminho).catch(() => null);
  if (!dados) return new Response(null, { status: 404 });

  const cabecalhos = { 'Content-Type': tipo, 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  // Vídeo: o navegador pede em pedaços para conseguir repetir do começo.
  const pedaco = /^bytes=(\d+)-(\d*)$/.exec(pedido.headers.get('range') ?? '');
  if (!pedaco) return new Response(new Uint8Array(dados), { headers: cabecalhos });
  const inicio = Number(pedaco[1]);
  const fim = Math.min(pedaco[2] ? Number(pedaco[2]) : Infinity, dados.length - 1);
  if (inicio > fim) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${dados.length}` } });
  return new Response(new Uint8Array(dados.subarray(inicio, fim + 1)), {
    status: 206,
    headers: { ...cabecalhos, 'Content-Range': `bytes ${inicio}-${fim}/${dados.length}` },
  });
}
