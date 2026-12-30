'use client';

import { useState } from 'react';
import { pagarFatura } from '@/acoes/lancamentos';
import type { Fatura } from '@/banco/tipos';
import { Selo } from './icone';
import { Campo, EntradaDeValor, ErroGeral, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao, opcoesDe } from './selecao';
import { CampoDeData } from './calendario';

/** Botão (ou linha de lista) que registra o pagamento de uma fatura. */
export function PagarFatura({ fatura: f, contas, hoje, emLinha }: { fatura: Fatura; contas: { id: number; nome: string }[]; hoje: string; emLinha?: boolean }) {
  const x = useTextos();
  const { t, formatar, nomeDoMes, distancia } = x;
  const [aberta, setAberta] = useState(false);
  const { enviar, erro, pendente } = useAcao();
  const janela = (
    <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Pagar fatura')} tamanho="estreita">
      <form className="campos" noValidate onSubmit={enviar(pagarFatura, () => setAberta(false))}>
        <input type="hidden" name="cartao" value={f.cartao_id} />
        <input type="hidden" name="fatura" value={f.fatura} />
        <p>{t('{cartao}, fatura de {mes}.', { cartao: f.cartao_nome, mes: nomeDoMes(f.fatura) })} {f.estado === 'aberta' && t('Ela ainda não fechou e pode receber novas compras.')}</p>
        <Campo nome="valor" rotulo={t('Valor pago')} erro={erro} dica={f.pago > 0 ? t('Já foram pagos {pago} de {total}.', { pago: formatar(f.pago), total: formatar(f.total) }) : undefined}>{({ name, ...p }) => <EntradaDeValor {...p} name={name} inicial={f.resta} />}</Campo>
        <Campo nome="conta" rotulo={t('Sai de')} erro={erro}>
          {(p) => <Selecao {...p} inicial={String(contas.some((c) => c.id === f.conta_id) ? f.conta_id : (contas[0]?.id ?? ''))} grupos={[{ opcoes: opcoesDe(contas, x) }]} />}
        </Campo>
        <Campo nome="data" rotulo={t('Data do pagamento')} erro={erro}>{(p) => <CampoDeData {...p} inicial={hoje} max={hoje} />}</Campo>
        <ErroGeral erro={erro} />
        <div className="janela-pe"><button className="botao botao-primario" disabled={pendente}>{t('Registrar pagamento')}</button></div>
      </form>
    </Janela>
  );
  if (!emLinha) return <><button type="button" className="botao botao-primario" onClick={() => setAberta(true)}>{t('Pagar fatura')}</button>{janela}</>;
  return (
    <li className="linha">
      <Selo icone="cartao" cor={f.cartao_cor} />
      <div className="linha-texto"><strong>{t('Fatura {nome}', { nome: f.cartao_nome })}</strong><small>{f.estado === 'aberta' ? t('Ainda aberta, valor parcial') : t('Fechada')}</small></div>
      <div className="linha-valor num">{formatar(f.resta)}<small className={f.vence < hoje ? 'ruim' : undefined}>{t(f.vence < hoje ? 'venceu {quando}' : 'vence {quando}', { quando: distancia(f.vence, hoje) })}</small></div>
      <div className="linha-acoes"><button type="button" className="botao botao-suave botao-p" onClick={() => setAberta(true)}>{t('Pagar')}</button></div>
      {janela}
    </li>
  );
}
