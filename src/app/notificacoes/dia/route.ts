import { comAparelho, escolhas } from '@/banco/aparelhos';
import { escrever, mandar } from '@/lib/avisar';
import { hoje } from '@/lib/datas';
import { prepararBancoAgora } from '@/lib/gravar';
import { avisoDasContas, avisoDoResumo } from '@/lib/notificacoes';

/**
 * Toda manhã: contas perto do vencimento e como vai o mês. Não grava nada no banco.
 * Na Vercel, o vercel.json deixa esta rota sem endereço público: só o agendador chega aqui.
 * Se ele chamar duas vezes, a segunda notificação entra no lugar da primeira.
 */
export async function POST() {
  await prepararBancoAgora();
  const agora = hoje();
  const envios = comAparelho().flatMap((id) => {
    const quer = escolhas(id);
    return escrever(id, (x) => [quer.contas ? avisoDasContas(x, id, agora) : null, quer.resumo ? avisoDoResumo(x, id, agora) : null]);
  });
  await mandar(envios, 10);
  console.log(`notificações do dia: ${envios.length}`);
  return Response.json({ ok: true });
}
