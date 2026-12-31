import { after } from 'next/server';
import { aparelhos, chavesDeEnvio, esquecerAparelhos } from '@/banco/aparelhos';
import { entregar, type Envio } from '@/lib/envio';
import { gravarSemPagina } from '@/lib/gravar';
import { textosDe, type Textos } from '@/lib/idioma';
import type { Mensagem } from '@/lib/notificacoes';

const HORA = 60 * 60;

/** Escreve as notificações da pessoa, no idioma de cada aparelho, com o banco como está agora. */
export function escrever(usuarioId: number, montar: (x: Textos) => (Mensagem | null)[]): Envio[] {
  return aparelhos(usuarioId).flatMap((aparelho) => montar(textosDe(aparelho.idioma)).flatMap((mensagem) => (mensagem ? [{ aparelho, mensagem }] : [])));
}

export async function mandar(envios: Envio[], horas = 1) {
  const chaves = chavesDeEnvio();
  if (!chaves || !envios.length) return;
  const mortos = await entregar(envios, chaves, horas * HORA);
  if (mortos.length) await gravarSemPagina(() => esquecerAparelhos(mortos));
}

/** Escreve já e manda depois da resposta: quem salvou não espera o serviço de notificação. */
export function avisar(usuarioId: number, montar: (x: Textos) => Mensagem) {
  const envios = escrever(usuarioId, (x) => [montar(x)]);
  if (envios.length) after(() => mandar(envios));
}
