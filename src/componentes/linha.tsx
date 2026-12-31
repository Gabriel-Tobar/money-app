'use client';

import { Check, Trash2 } from 'lucide-react';
import { useOptimistic, useState } from 'react';
import { marcarPago } from '@/acoes/lancamentos';
import type { Lancamento } from '@/banco/tipos';
import type { Textos } from '@/lib/idioma';
import { Selo } from './icone';
import { useAcao } from './interface';
import { ApagarLancamento, useLancamento } from './lancamento';
import { useTextos } from './textos';

const seloDe = (l: Lancamento) =>
  l.tipo === 'transferencia' ? { icone: 'transferencia', cor: '#257de0' }
  : l.tipo === 'fatura' ? { icone: 'cartao', cor: '#6a4ce2' }
  : { icone: l.categoria_icone ?? 'etiqueta', cor: l.categoria_cor ?? '#8a948f' };

function detalhe(l: Lancamento, { t, dado }: Textos, naFatura?: boolean): string {
  if (l.tipo === 'transferencia') return t('{de} para {para}', { de: dado(l.conta_nome!), para: dado(l.conta_destino_nome!) });
  if (l.tipo === 'fatura') return t('Pago com {conta}', { conta: dado(l.conta_nome!) });
  const partes = [l.categoria_nome ? dado(l.categoria_nome) : t('Sem categoria')];
  if (!naFatura) partes.push(l.cartao_nome ?? dado(l.conta_nome!));
  if (l.parcela_total) partes.push(t('parcela {n} de {total}', { n: l.parcela_num!, total: l.parcela_total }));
  if (l.tipo === 'entrada' && l.cartao_id) partes.push(t('estorno'));
  return partes.join(', ');
}

/** Uma linha de lançamento. Com `vencimento`, mostra em quanto tempo vence. */
export function Linha({ l, hoje, vencimento, comData, naFatura }: { l: Lancamento; hoje: string; vencimento?: boolean; comData?: boolean; naFatura?: boolean }) {
  const x = useTextos();
  const { t, dado, formatar, diaCurto, distancia } = x;
  const { abrir } = useLancamento();
  const { executar } = useAcao();
  const [feito, marcarFeito] = useOptimistic(false);
  const [apagando, setApagando] = useState(false);
  const aberto = l.pago_em === null;
  const atrasado = aberto && l.data < hoje;
  const entrou = l.tipo === 'entrada';
  const rotulo = entrou ? t('Recebi') : l.tipo === 'transferencia' ? t('Transferi') : t('Paguei');

  return (
    <li className={`linha ${aberto && !vencimento ? 'pendente' : ''}`}>
      <Selo {...seloDe(l)} />
      <div className="linha-texto">
        {l.tipo === 'fatura' ? <strong>{t('Fatura {nome}', { nome: l.cartao_nome! })}</strong> : <button type="button" onClick={() => abrir({ editar: l })}>{dado(l.descricao)}</button>}
        <small>{detalhe(l, x, naFatura)}</small>
      </div>
      <div className={`linha-valor num ${entrou ? 'entrada-cor' : ''}`}>
        {entrou && '+'}{formatar(l.valor)}
        {comData && !aberto && <small>{diaCurto(l.data)}</small>}
        {aberto && <small className={atrasado ? 'ruim' : undefined}>{vencimento ? t(entrou ? 'previsto {quando}' : atrasado ? 'venceu {quando}' : 'vence {quando}', { quando: distancia(l.data, hoje) }) : atrasado ? t('atrasado') : t('pendente')}</small>}
      </div>
      {(aberto || l.tipo === 'fatura') && (
        <div className="linha-acoes">
          {aberto
            ? <button type="button" className={`botao botao-p ${feito ? 'botao-primario feito' : 'botao-suave'}`} disabled={feito} onClick={() => executar(() => marcarPago(l.id, true), { jaMostrar: () => marcarFeito(true), desfazer: () => marcarPago(l.id, false), errosEmAviso: true })}><Check size={15} aria-hidden />{rotulo}</button>
            : <button type="button" className="botao-icone" onClick={() => setApagando(true)} aria-label={t('Desfazer pagamento')}><Trash2 size={17} /></button>}
        </div>
      )}
      <ApagarLancamento lancamento={l} aberta={apagando} aoFechar={() => setApagando(false)} />
    </li>
  );
}
