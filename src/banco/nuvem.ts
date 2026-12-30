import { BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { criarGuardiao, type Deposito } from './guardiao.ts';

// Produção e testes de publicação não dividem o mesmo arquivo.
const PASTA = process.env.VERCEL_ENV ?? 'desenvolvimento';
const ARQUIVO = `${PASTA}/money.db`;
const TIPO = 'application/vnd.sqlite3';

const existe = (caminho: string) => head(caminho).catch(() => null);

/** Uma cópia por dia da semana: sempre há como voltar até sete dias. */
let copiado = '';
async function copiar(bytes: Uint8Array) {
  const hoje = new Date().toDateString();
  if (copiado === hoje) return;
  copiado = hoje;
  const caminho = `${PASTA}/copias/${hoje.slice(0, 3).toLowerCase()}.db`;
  try {
    if ((await existe(caminho))?.uploadedAt.toDateString() === hoje) return;
    await put(caminho, Buffer.from(bytes), { access: 'private', allowOverwrite: true, contentType: TIPO });
  } catch (e) {
    console.error('Cópia do dia não foi feita', e);
  }
}

const blob: Deposito = {
  async ler(versao) {
    const r = await get(ARQUIVO, { access: 'private', useCache: false, ifNoneMatch: versao ?? undefined });
    if (!r) return null;
    if (r.statusCode === 304) return 'igual';
    return { bytes: new Uint8Array(await new Response(r.stream).arrayBuffer()), versao: r.blob.etag };
  },
  async guardar(bytes, versao) {
    try {
      const { etag } = await put(ARQUIVO, Buffer.from(bytes), { access: 'private', contentType: TIPO, ...(versao ? { ifMatch: versao } : { allowOverwrite: false }) });
      await copiar(bytes);
      return etag;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || (!versao && (await existe(ARQUIVO)))) return null;
      throw e;
    }
  },
};

export const guardiao = criarGuardiao(blob);
