'use client';

import { Bell, BellOff, Send, X } from 'lucide-react';
import { useEffect, useOptimistic, useState } from 'react';
import { chaveDasNotificacoes, desligarNotificacoes, escolherNotificacoes, ligarNotificacoes, testarNotificacao } from '@/acoes/notificacoes';
import type { Escolhas } from '@/banco/aparelhos';
import type { Resultado } from '@/lib/campos';
import { Interruptor, useAcao } from './interface';
import { useTextos } from './textos';

type Situacao = 'pronto' | 'sem-suporte' | 'falta-atalho' | 'bloqueado';

const noAtalho = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const noIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** No iPhone, a Apple só entrega notificação a site que está na tela de início. */
function verSituacao(): Situacao {
  if (noIphone() && !noAtalho()) return 'falta-atalho';
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'sem-suporte';
  return Notification.permission === 'denied' ? 'bloqueado' : 'pronto';
}

const emBytes = (texto: string) => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function inscrever(calado = false): Promise<Resultado> {
  const chave = emBytes(await chaveDasNotificacoes());
  const registro = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
  await navigator.serviceWorker.ready;
  let inscricao = await registro.pushManager.getSubscription();
  // Uma inscrição feita com outra chave não recebe nada deste Money.
  const usada = inscricao?.options.applicationServerKey;
  if (inscricao && usada && String(new Uint8Array(usada)) !== String(chave)) {
    await inscricao.unsubscribe();
    inscricao = null;
  }
  inscricao ??= await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
  return ligarNotificacoes(inscricao.toJSON(), calado);
}

function useLigar() {
  const acao = useAcao();
  const ligar = (aoConcluir?: () => void) => {
    // O pedido precisa sair do próprio toque, antes de qualquer espera.
    const permissao = Notification.requestPermission();
    acao.executar(async () => {
      if ((await permissao) !== 'granted') return { ok: false, erro: 'Este navegador não deixou ligar as notificações.' };
      return inscrever().catch((e): Resultado => { console.error(e); return { ok: false, erro: 'Este navegador não deixou ligar as notificações.' }; });
    }, { errosEmAviso: true, aoConcluir });
  };
  return { ...acao, ligar };
}

export function Notificacoes({ ligado, escolhas }: { ligado: boolean; escolhas: Escolhas }) {
  const { t } = useTextos();
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const { ligar, executar, pendente } = useLigar();
  const [quer, mudar] = useOptimistic(escolhas);
  useEffect(() => setSituacao(verSituacao()), [pendente]);

  const trocar = (qual: keyof Escolhas) => (v: boolean) => {
    const nova = { ...quer, [qual]: v };
    executar(() => escolherNotificacoes(nova), { jaMostrar: () => mudar(nova), errosEmAviso: true });
  };
  const desligar = () => executar(async () => {
    const r = await desligarNotificacoes();
    await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().then((i) => i?.unsubscribe()).catch(() => {});
    return r;
  }, { errosEmAviso: true });

  if (situacao === 'falta-atalho') {
    return (
      <div className="pilha" style={{ gap: 14 }}>
        <p>{t('No iPhone, as notificações funcionam com o Money na tela de início. É rápido:')}</p>
        <ol className="passos-curtos">
          <li>{t('No Safari, toque em Compartilhar.')}</li>
          <li>{t('Escolha Adicionar à Tela de Início.')}</li>
          <li>{t('Abra o Money pela moeda e volte aqui.')}</li>
        </ol>
      </div>
    );
  }
  if (situacao === 'sem-suporte') return <p>{t('Este navegador não recebe notificações. No celular, use o Chrome ou o Safari e adicione o Money à tela de início.')}</p>;
  if (situacao === 'bloqueado') return <p>{t('As notificações do Money estão bloqueadas neste aparelho. Libere nas configurações do navegador ou do celular e abra esta página de novo.')}</p>;
  if (!ligado) {
    return (
      <div className="pilha" style={{ gap: 14 }}>
        <p>{t('Depois de cada gasto, o celular mostra quanto você ainda pode gastar no mês. Também lembra das contas e conta como você está indo.')}</p>
        <div><button type="button" className="botao botao-primario" disabled={!situacao || pendente} onClick={() => ligar()}><Bell size={17} aria-hidden />{t('Ligar notificações')}</button></div>
        <p className="dica">{t('Vale para este aparelho. No celular, adicione o Money à tela de início para receber com ele fechado.')}</p>
      </div>
    );
  }
  return (
    <div className="pilha" style={{ gap: 16 }}>
      <Interruptor name="gastos" rotulo={t('Depois de cada gasto')} detalhe={t('Quanto ainda dá para gastar no mês')} marcado={quer.gastos} aoMudar={trocar('gastos')} />
      <Interruptor name="contas" rotulo={t('Contas e faturas')} detalhe={t('De manhã, na véspera, no dia e no dia seguinte ao vencimento')} marcado={quer.contas} aoMudar={trocar('contas')} />
      <Interruptor name="resumo" rotulo={t('Como está o mês')} detalhe={t('Toda segunda e no primeiro dia do mês')} marcado={quer.resumo} aoMudar={trocar('resumo')} />
      <div className="topo-acoes">
        <button type="button" className="botao" disabled={pendente} onClick={() => executar(testarNotificacao, { errosEmAviso: true })}><Send size={16} aria-hidden />{t('Enviar um teste')}</button>
        <button type="button" className="botao" disabled={pendente} onClick={desligar}><BellOff size={16} aria-hidden />{t('Desligar neste aparelho')}</button>
      </div>
      <p className="dica">{t('As escolhas valem para todos os seus aparelhos com notificação ligada.')}</p>
    </div>
  );
}

/** O navegador às vezes troca o endereço das notificações sozinho. Sem isto, elas parariam de chegar. */
export function ManterNotificacoes({ endereco }: { endereco: string }) {
  useEffect(() => {
    if (verSituacao() !== 'pronto' || Notification.permission !== 'granted') return;
    void (async () => {
      const registro = await navigator.serviceWorker.getRegistration('/sw.js');
      const inscricao = await registro?.pushManager.getSubscription();
      if (inscricao?.endpoint !== endereco) await inscrever(true);
    })().catch(() => {});
    // Só ao abrir o Money: depois de ligar, o endereço muda e já está certo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

const DISPENSADO = 'money:sem-convite';

/** Para quem abriu o Money pelo atalho da tela de início e ainda não ligou as notificações. */
export function ConviteDeNotificacoes() {
  const { t } = useTextos();
  const [mostrar, setMostrar] = useState(false);
  const { ligar, pendente } = useLigar();
  useEffect(() => {
    let dispensado = null;
    try { dispensado = localStorage.getItem(DISPENSADO); } catch { /* sem armazenamento: convida */ }
    setMostrar(noAtalho() && verSituacao() === 'pronto' && !dispensado);
  }, []);
  if (!mostrar) return null;
  const dispensar = () => {
    try { localStorage.setItem(DISPENSADO, '1'); } catch { /* convida de novo na próxima vez */ }
    setMostrar(false);
  };
  return (
    <section className="folha convite">
      <Bell size={20} aria-hidden />
      <p>{t('Quer saber quanto ainda pode gastar, sem abrir o Money?')}</p>
      <button type="button" className="botao botao-primario" disabled={pendente} onClick={() => ligar(() => setMostrar(false))}>{t('Ligar notificações')}</button>
      <button type="button" className="botao-icone" onClick={dispensar} aria-label={t('Agora não')}><X size={18} /></button>
    </section>
  );
}
