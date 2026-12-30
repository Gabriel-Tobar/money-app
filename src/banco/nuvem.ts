import { gunzipSync, gzipSync } from 'node:zlib';
import { BlobPreconditionFailedError, get, head, put } from '@vercel/blob';
import { after } from 'next/server';
import { criarGuardiao, type Deposito } from './guardiao.ts';

// Produção e testes de publicação não dividem o mesmo arquivo.
const PASTA = process.env.VERCEL_ENV ?? 'desenvolvimento';
const ARQUIVO = `${PASTA}/money.db.gz`;
const TIPO = 'application/gzip';

// O arquivo inteiro viaja a cada gravação; comprimido, a espera de quem salvou é menor.
const embalar = (bytes: Uint8Array) => gzipSync(bytes);
const desembalar = async (corpo: ReadableStream) => new Uint8Array(gunzipSync(await new Response(corpo).arrayBuffer()));

// Além do limite de tempo, o sinal faz cada leitura sair de verdade: sem ele, o React repete a primeira resposta
// para todas as leituras iguais feitas enquanto uma página é montada.
const direto = () => ({ abortSignal: AbortSignal.timeout(10_000) });

const existe = (caminho: string) => head(caminho, direto()).catch(() => null);

/** Uma cópia por dia da semana: sempre há como voltar até sete dias. */
let copiado = '';
async function copiar(pacote: Buffer) {
  const hoje = new Date().toDateString();
  if (copiado === hoje) return;
  copiado = hoje;
  const caminho = `${PASTA}/copias/${hoje.slice(0, 3).toLowerCase()}.db.gz`;
  try {
    if ((await existe(caminho))?.uploadedAt.toDateString() === hoje) return;
    await put(caminho, pacote, { access: 'private', allowOverwrite: true, contentType: TIPO });
  } catch (e) {
    console.error('Cópia do dia não foi feita', e);
  }
}

const blob: Deposito = {
  async ler(versao) {
    const r = await get(ARQUIVO, { access: 'private', useCache: false, ifNoneMatch: versao ?? undefined, ...direto() });
    if (!r) return null;
    if (r.statusCode === 304) return 'igual';
    return { bytes: await desembalar(r.stream), versao: r.blob.etag };
  },
  async guardar(bytes, versao) {
    const inicio = Date.now();
    const pacote = embalar(bytes);
    try {
      const { etag } = await put(ARQUIVO, pacote, { access: 'private', contentType: TIPO, ...(versao ? { ifMatch: versao } : { allowOverwrite: false }) });
      console.log(`banco guardado: ${Math.ceil(pacote.length / 1024)} KB em ${Date.now() - inicio} ms`);
      after(() => copiar(pacote));
      return etag;
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || (!versao && (await existe(ARQUIVO)))) return null;
      throw e;
    }
  },
};

// Páginas e rotas são empacotadas separadas e cada pacote teria o seu guardião. No processo só pode haver um.
const guarda = globalThis as typeof globalThis & { __moneyGuardiao?: ReturnType<typeof criarGuardiao> };
export const guardiao = (guarda.__moneyGuardiao ??= criarGuardiao(blob));
