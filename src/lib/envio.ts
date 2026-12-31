import { generateVAPIDKeys, sendNotification } from 'web-push';
import type { Aparelho, ChavesDeEnvio } from '../banco/aparelhos.ts';
import type { Mensagem } from './notificacoes.ts';

// Os serviços que entregam notificação para cada navegador: Google, Apple, Mozilla e Microsoft.
// O endereço vem do navegador, e sem esta lista daria para fazer o servidor chamar qualquer lugar.
const SERVICOS = ['fcm.googleapis.com', 'push.apple.com', 'push.services.mozilla.com', 'notify.windows.com'];

export function servicoConhecido(endereco: string): boolean {
  if (endereco.length > 1000 || !URL.canParse(endereco)) return false;
  const { protocol, hostname, port, username } = new URL(endereco);
  return protocol === 'https:' && !port && !username && SERVICOS.some((s) => hostname === s || hostname.endsWith(`.${s}`));
}

export const novasChaves = (): ChavesDeEnvio => {
  const { publicKey, privateKey } = generateVAPIDKeys();
  return { publica: publicKey, privada: privateKey };
};

export type Envio = { aparelho: Aparelho; mensagem: Mensagem };

// Quem o serviço procuraria em caso de problema. Precisa ser um endereço de verdade: a Apple recusa os inventados.
const CONTATO = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'github.com/Gabriel-Tobar/money-app'}`;

/** O conteúdo vai cifrado: só o aparelho consegue ler. Devolve os aparelhos que não existem mais. */
export async function entregar(envios: Envio[], chaves: ChavesDeEnvio, validade: number): Promise<number[]> {
  const mortos = await Promise.all(envios.map(async ({ aparelho: a, mensagem }) => {
    try {
      await sendNotification({ endpoint: a.endereco, keys: { p256dh: a.chave, auth: a.segredo } }, JSON.stringify(mensagem), {
        vapidDetails: { subject: CONTATO, publicKey: chaves.publica, privateKey: chaves.privada },
        TTL: validade, urgency: 'high', topic: mensagem.tag, timeout: 8000,
      });
      return null;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) return a.id;
      // Sem o endereço no registro: quem o tem consegue chegar até o aparelho.
      console.error(`Notificação não entregue em ${new URL(a.endereco).hostname}: ${status ?? (e as Error).name}`);
      return null;
    }
  }));
  return mortos.filter((id) => id !== null);
}
