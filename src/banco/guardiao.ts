import { lerArquivo, numeroDaGravacao, trocarBanco } from './conexao.ts';

/** Onde o arquivo do banco fica guardado quando o disco do servidor não dura, como na Vercel. */
export type Deposito = {
  /** Traz o arquivo, ou diz que é o mesmo da versão informada. null: ainda não existe nenhum. */
  ler(versao: string | null): Promise<{ bytes: Uint8Array; versao: string } | 'igual' | null>;
  /** Guarda só se ninguém guardou depois da versão informada. null: alguém chegou antes. */
  guardar(bytes: Uint8Array, versao: string | null): Promise<string | null>;
};

// Por quanto tempo uma conferência vale para leitura. Quem acabou de salvar não espera: veja `minimo`.
export const CONFIANCA = 60_000;
const TENTATIVAS = 5;
// O Blob promete a versão mais nova. Se um dia responder com uma antiga, pergunta de novo por até 1,5 segundo.
const ESPERAS = [100, 200, 400, 800];

/**
 * Mantém a cópia local igual à do depósito.
 * Leitura: confere de tempos em tempos. Gravação: uma por vez, e só vale depois que o depósito aceitar.
 * Cada gravação tem um número maior que o da anterior; é ele que impede a cópia de voltar no tempo.
 */
export function criarGuardiao(deposito: Deposito) {
  let versao: string | null = null;
  let numero = 0; // da última gravação aceita que este servidor conhece
  let conferido = 0; // 0: a cópia local não serve e precisa ser trazida de novo
  let gravando = false;
  let fila: Promise<unknown> = Promise.resolve();

  const naVez = <T>(fn: () => Promise<T>): Promise<T> => {
    const vez = fila.then(fn);
    fila = vez.catch(() => {});
    return vez;
  };
  const descartar = () => { versao = null; conferido = 0; };

  /** Lê o depósito até vir uma gravação de número `minimo` ou maior. Se não vier, vale o que está lá. */
  async function buscar(minimo: number) {
    for (let vez = 0; ; vez++) {
      const quando = Date.now();
      const r = await deposito.ler(versao);
      const n = r === 'igual' ? numero : r ? numeroDaGravacao(r.bytes) : 0;
      if (n >= minimo || vez === ESPERAS.length) return { r, n, quando };
      await new Promise((pronto) => setTimeout(pronto, ESPERAS[vez]));
    }
  }
  function receber({ r, n, quando }: Awaited<ReturnType<typeof buscar>>) {
    if (r !== 'igual') {
      trocarBanco(r?.bytes ?? null);
      versao = r?.versao ?? null;
      numero = n;
    }
    conferido = quando;
  }

  /**
   * `minimo`: número da última gravação de quem está pedindo. Uma cópia anterior a ela não serve.
   * `confianca` zero confere de novo, para quem não tem como dizer esse número.
   */
  async function preparar(minimo = 0, confianca = CONFIANCA) {
    const desde = Date.now() - confianca;
    const serve = () => conferido > 0 && numero >= minimo;
    const fresco = () => serve() && conferido >= desde;
    if (fresco() || (serve() && gravando && confianca > 0)) return;
    await naVez(async () => { if (!fresco()) receber(await buscar(Math.max(numero, minimo))); });
  }

  /** Roda `fn` e guarda o resultado. Se outra pessoa salvou no meio, traz a versão dela e roda de novo por cima. */
  const gravar = <T>(fn: () => T | Promise<T>): Promise<T> => naVez(async () => {
    gravando = true;
    try {
      for (let vez = 1; vez <= TENTATIVAS; vez++) {
        if (!conferido) receber(await buscar(numero));
        const antes = numeroDaGravacao(lerArquivo());
        let r: T;
        try {
          r = await fn();
        } catch (e) {
          if (numeroDaGravacao(lerArquivo()) !== antes) descartar();
          throw e;
        }
        const bytes = lerArquivo();
        const novo = numeroDaGravacao(bytes);
        if (novo === antes) return r;

        const base = versao;
        // Até o depósito responder, a cópia local tem algo que pode não valer.
        descartar();
        const aceita = await deposito.guardar(bytes, base);
        if (aceita) {
          versao = aceita;
          numero = novo;
          conferido = Date.now();
          return r;
        }
        // Recusado: lá já existe algo mais novo que a nossa base.
        const la = await buscar(numero + 1);
        receber(la);
        // A resposta pode ter se perdido no caminho e o arquivo que está lá ser justamente este.
        if (la.r && la.r !== 'igual' && Buffer.compare(bytes, la.r.bytes) === 0) return r;
      }
      throw new Error('Muita gente salvando ao mesmo tempo.');
    } finally {
      gravando = false;
    }
  });

  return { preparar, gravar, numero: () => numero };
}
