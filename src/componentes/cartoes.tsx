'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { apagarCartao, arquivarCartao, salvarCartao } from '@/acoes/cadastros';
import type { Cartao } from '@/banco/tipos';
import { Campo, EntradaDeValor, ErroGeral, EscolhaDeCor, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao, opcoesDe } from './selecao';

type Contas = { id: number; nome: string }[];

export function NovoCartao({ contas }: { contas: Contas }) {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao" onClick={() => setAberta(true)}><Plus size={18} aria-hidden />{t('Novo cartão')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Novo cartão')} tamanho="estreita"><Formulario contas={contas} aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

export function EditarCartao({ cartao, contas }: { cartao: Cartao; contas: Contas }) {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao-texto" onClick={() => setAberta(true)}>{t('Editar cartão')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Editar cartão')} tamanho="estreita"><Formulario cartao={cartao} contas={contas} aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

function Formulario({ cartao: c, contas, aoFechar }: { cartao?: Cartao; contas: Contas; aoFechar: () => void }) {
  const x = useTextos();
  const { t } = x;
  const { enviar, executar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarCartao, aoFechar)}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <Campo nome="nome" rotulo={t('Apelido')} erro={erro} dica={t('Não informe o número do cartão.')}>{(p) => <input {...p} className="entrada" maxLength={40} defaultValue={c?.nome} autoFocus={!c} />}</Campo>
      <Campo nome="limite" rotulo={t('Limite')} erro={erro}>{({ name, ...p }) => <EntradaDeValor {...p} name={name} inicial={c?.limite ?? 0} />}</Campo>
      <div className="dupla">
        <Campo nome="fechamento" rotulo={t('Fecha no dia')} erro={erro}>{(p) => <input {...p} type="number" min={1} max={31} className="entrada" defaultValue={c?.dia_fechamento} />}</Campo>
        <Campo nome="vencimento" rotulo={t('Vence no dia')} erro={erro}>{(p) => <input {...p} type="number" min={1} max={31} className="entrada" defaultValue={c?.dia_vencimento} />}</Campo>
      </div>
      {c && c.usos > 0 && <p className="dica">{t('Mudar os dias vale para as próximas compras. As já lançadas continuam na fatura em que estão.')}</p>}
      <Campo nome="conta" rotulo={t('Conta que paga a fatura')} erro={erro} opcional>
        {(p) => <Selecao {...p} inicial={String(c?.conta_id ?? (c ? '' : (contas[0]?.id ?? '')))} grupos={[{ opcoes: [{ valor: '', nome: t('Escolher na hora') }, ...opcoesDe(contas, x)] }]} />}
      </Campo>
      <EscolhaDeCor inicial={c?.cor ?? '#6a4ce2'} />
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {c && (c.arquivado
          ? <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => arquivarCartao(c.id, false), { aoConcluir: aoFechar })}>{t('Reativar')}</button>
          : c.usos > 0
            ? <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => arquivarCartao(c.id, true), { aoConcluir: aoFechar })}>{t('Arquivar')}</button>
            : <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => apagarCartao(c.id), { aoConcluir: aoFechar })}>{t('Apagar')}</button>)}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}
