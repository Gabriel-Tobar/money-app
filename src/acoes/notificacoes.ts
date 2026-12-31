'use server';

import { revalidatePath } from 'next/cache';
import { chavesDeEnvio, criarChavesDeEnvio, desligarAparelho, guardarEscolhas, ligarAparelho, type Escolhas } from '@/banco/aparelhos';
import { aparelhoAtual, esquecerEsteAparelho, idDoAparelho, lembrarAparelho } from '@/lib/aparelho';
import { avisar } from '@/lib/avisar';
import type { Resultado } from '@/lib/campos';
import { hoje } from '@/lib/datas';
import { novasChaves, servicoConhecido } from '@/lib/envio';
import { gravar, salvar } from '@/lib/gravar';
import { avisoDeBoasVindas } from '@/lib/notificacoes';
import { preferencias } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

/** O navegador precisa dela para aceitar as notificações deste Money. */
export async function chaveDasNotificacoes(): Promise<string> {
  await exigirUsuario();
  if (!chavesDeEnvio()) await gravar(() => criarChavesDeEnvio(novasChaves()));
  return chavesDeEnvio()!.publica;
}

const CODIGO = /^[\w-]{16,200}={0,2}$/;

/** `calado`: o navegador trocou o endereço sozinho, e a pessoa já tinha ligado. */
export async function ligarNotificacoes(inscricao: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } }, calado = false): Promise<Resultado> {
  const u = await exigirUsuario();
  const [endereco, chave, segredo] = [inscricao?.endpoint, inscricao?.keys?.p256dh, inscricao?.keys?.auth].map((v) => (typeof v === 'string' ? v : ''));
  if (!servicoConhecido(endereco) || !CODIGO.test(chave) || !CODIGO.test(segredo)) return { ok: false, erro: 'Este navegador não deixou ligar as notificações.' };
  const { idioma } = await preferencias();
  const antigo = await idDoAparelho();
  const r = await salvar(() => ({ ok: true, dados: ligarAparelho(u.id, { endereco, chave, segredo, idioma }, antigo) }));
  if (!r.ok) return r;
  await lembrarAparelho(r.dados as number);
  revalidatePath('/', 'layout');
  if (!calado) avisar(u.id, (x) => avisoDeBoasVindas(x, u.id, hoje()));
  return { ok: true, mensagem: calado ? undefined : 'Notificações ligadas neste aparelho.' };
}

export async function desligarNotificacoes(): Promise<Resultado> {
  const u = await exigirUsuario();
  const este = await aparelhoAtual(u.id);
  if (este) await gravar(() => desligarAparelho(u.id, este.id));
  await esquecerEsteAparelho();
  revalidatePath('/', 'layout');
  return { ok: true, mensagem: 'Notificações desligadas neste aparelho.' };
}

export async function escolherNotificacoes(e: Escolhas): Promise<Resultado> {
  const u = await exigirUsuario();
  return salvar(() => {
    guardarEscolhas(u.id, { gastos: e.gastos === true, contas: e.contas === true, resumo: e.resumo === true });
    revalidatePath('/', 'layout');
    return { ok: true };
  });
}

export async function testarNotificacao(): Promise<Resultado> {
  const u = await exigirUsuario();
  avisar(u.id, (x) => avisoDeBoasVindas(x, u.id, hoje()));
  return { ok: true, mensagem: 'Notificação enviada. Ela chega em alguns segundos.' };
}
