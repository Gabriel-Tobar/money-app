import { readFileSync } from 'node:fs';
import { CAMINHO_DO_BANCO, contarMudancas, trocarBanco } from './conexao.ts';

/** Onde o arquivo do banco fica guardado quando o disco do servidor não dura, como na Vercel. */
export type Deposito = {
  /** Traz o arquivo, ou diz que é o mesmo da versão informada. null: ainda não existe nenhum. */
  ler(versao: string | null): Promise<{ bytes: Uint8Array; versao: string } | 'igual' | null>;
  /** Guarda só se ninguém guardou depois da versão informada. null: alguém chegou antes. */
  guardar(bytes: Uint8Array, versao: string | null): Promise<string | null>;
};

// Por quanto tempo uma conferência vale para leitura. Quem acabou de salvar não espera: veja `desde`.
export const CONFIANCA = 60_000;
const TENTATIVAS = 5;

/**
 * Mantém a cópia local igual à do depósito.
 * Leitura: confere de tempos em tempos. Gravação: uma por vez, e só vale depois que o depósito aceitar.
 */
export function criarGuardiao(deposito: Deposito) {
  let versao: string | null = null;
  let conferido = 0; // 0: a cópia local não serve e precisa ser trazida de novo
  let gravando = false;
  let fila: Promise<unknown> = Promise.resolve();

  const naVez = <T>(fn: () => Promise<T>): Promise<T> => {
    const vez = fila.then(fn);
    fila = vez.catch(() => {});
    return vez;
  };
  const descartar = () => { versao = null; conferido = 0; };

  async function conferir() {
    const agora = Date.now();
    const r = await deposito.ler(versao);
    if (r !== 'igual') {
      trocarBanco(r?.bytes ?? null);
      versao = r?.versao ?? null;
    }
    conferido = agora;
  }

  /** `desde`: momento da última gravação de quem está pedindo. Conferência mais velha que isso não serve. */
  async function preparar(desde = 0) {
    const fresco = () => conferido > 0 && conferido >= Math.max(Date.now() - CONFIANCA, desde);
    if (fresco() || (conferido && gravando)) return;
    await naVez(async () => { if (!fresco()) await conferir(); });
  }

  /** Roda `fn` e guarda o resultado. Se outra pessoa salvou no meio, traz a versão dela e roda de novo por cima. */
  const gravar = <T>(fn: () => T | Promise<T>): Promise<T> => naVez(async () => {
    gravando = true;
    try {
      for (let vez = 1; vez <= TENTATIVAS; vez++) {
        if (!conferido) await conferir();
        const antes = contarMudancas();
        let r: T;
        try {
          r = await fn();
        } catch (e) {
          if (contarMudancas() !== antes) descartar();
          throw e;
        }
        if (contarMudancas() === antes) return r;

        const bytes = readFileSync(CAMINHO_DO_BANCO);
        const base = versao;
        // Até o depósito responder, a cópia local tem algo que pode não valer.
        descartar();
        let nova = await deposito.guardar(bytes, base);
        if (!nova) {
          // A resposta pode ter se perdido no caminho e o arquivo que está lá ser justamente este.
          const la = await deposito.ler(null);
          if (la && la !== 'igual' && bytes.equals(la.bytes)) nova = la.versao;
        }
        if (nova) {
          versao = nova;
          conferido = Date.now();
          return r;
        }
      }
      throw new Error('Muita gente salvando ao mesmo tempo.');
    } finally {
      gravando = false;
    }
  });

  return { preparar, gravar };
}
