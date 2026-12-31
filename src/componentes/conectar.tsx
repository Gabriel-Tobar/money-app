'use client';

import Link from 'next/link';
import { useState } from 'react';
import { responderPedido } from '@/acoes/muse';
import type { Pedido } from '@/lib/oauth';
import { ErroGeral, useAcao } from './interface';
import { useTextos } from './textos';

export function Autorizar({ pedido, nome, de, email }: { pedido: Pedido; nome: string; de: 'muse' | 'computador'; email: string }) {
  const { t, rico } = useTextos();
  const [anotar, setAnotar] = useState(true);
  const [saindo, setSaindo] = useState(false);
  const { executar, erro, pendente } = useAcao();
  const responder = (resposta: 'anotar' | 'ver' | 'nao') => executar(() => responderPedido(pedido, resposta), {
    naHora: true, aoConcluir: (volta) => { setSaindo(true); location.assign(volta!); },
  });
  return (
    <>
      <h1>{t('Conectar {nome} ao Money?', { nome })}</h1>
      <div className="campos">
        <p>{rico('Você entrou como {email}.', { email: <strong>{email}</strong> })} {de === 'muse'
          ? t('O Muse vai consultar seus gastos, contas, cartões e limites para responder na conversa. O que ele consulta passa pela Meta.')
          : t('Este é um programa no seu computador. Ele vai consultar seus gastos, contas, cartões e limites.')}</p>
        <div className="campo">
          <span className="rotulo" id="rotulo-permissao">{t('O que ele pode fazer')}</span>
          <div className="segmentos" role="group" aria-labelledby="rotulo-permissao">
            <button type="button" aria-pressed={anotar} onClick={() => setAnotar(true)}>{t('Ver e anotar')}</button>
            <button type="button" aria-pressed={!anotar} onClick={() => setAnotar(false)}>{t('Só ver')}</button>
          </div>
          <span className="dica">{anotar ? t('Anota gastos, marca contas como pagas e muda o limite do mês. Só apaga o que ele mesmo anotou.') : t('Responde perguntas, sem mudar nada.')}</span>
        </div>
        <ErroGeral erro={erro} />
        <button type="button" className="botao botao-primario" disabled={pendente || saindo} onClick={() => responder(anotar ? 'anotar' : 'ver')}>{t('Conectar')}</button>
        <button type="button" className="botao" disabled={pendente || saindo} onClick={() => responder('nao')}>{t('Cancelar')}</button>
      </div>
      <p className="acesso-legal">{rico('Só conecte se foi você que pediu. Dá para desconectar quando quiser em {configuracoes}.', { configuracoes: <Link href="/configuracoes">{t('Configurações')}</Link> })}</p>
    </>
  );
}
