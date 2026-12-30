'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { apagarConta, arquivarConta, salvarConta } from '@/acoes/cadastros';
import type { Conta } from '@/banco/tipos';
import type { Chave } from '@/lib/idioma';
import { Selo } from './icone';
import { Campo, EntradaDeValor, ErroGeral, EscolhaDeCor, Interruptor, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao } from './selecao';

const TIPOS = { corrente: ['Conta corrente', 'banco'], poupanca: ['Poupança', 'cofre'], dinheiro: ['Dinheiro em mãos', 'moedas'], investimento: ['Investimento', 'grafico'], outra: ['Outra', 'etiqueta'] } satisfies Record<string, [Chave, string]> as Record<Conta['tipo'], [Chave, string]>;

export function NovaConta() {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao" onClick={() => setAberta(true)}><Plus size={18} aria-hidden />{t('Nova conta')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Nova conta')} tamanho="estreita"><Formulario aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

export function ContaLinha({ conta: c, unica }: { conta: Conta; unica: boolean }) {
  const { t, dado, formatar } = useTextos();
  const [aberta, setAberta] = useState(false);
  const { executar, pendente } = useAcao();
  const fechar = () => setAberta(false);
  return (
    <li className="linha">
      <Selo icone={TIPOS[c.tipo][1]} cor={c.cor} tamanho={42} />
      <div className="linha-texto">
        <button type="button" onClick={() => setAberta(true)}>{dado(c.nome)}</button>
        <small>{t(TIPOS[c.tipo][0])}</small>
      </div>
      <div className={`linha-valor num ${c.saldo < 0 ? 'ruim' : ''}`}>{formatar(c.saldo)}</div>
      {c.arquivada
        ? <button type="button" className="botao botao-p" disabled={pendente} onClick={() => executar(() => arquivarConta(c.id, false), { errosEmAviso: true })}>{t('Reativar')}</button>
        : <Link className="botao botao-p" href={`/lancamentos?origem=conta:${c.id}`}>{t('Extrato')}</Link>}
      <Janela aberta={aberta} aoFechar={fechar} titulo={t('Editar conta')} tamanho="estreita"><Formulario conta={c} unica={unica} aoFechar={fechar} /></Janela>
    </li>
  );
}

function Formulario({ conta, unica, aoFechar }: { conta?: Conta; unica?: boolean; aoFechar: () => void }) {
  const { t, dado } = useTextos();
  const { enviar, executar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarConta, aoFechar)}>
      {conta && <input type="hidden" name="id" value={conta.id} />}
      <Campo nome="nome" rotulo={t('Nome')} erro={erro}>{(p) => <input {...p} className="entrada" maxLength={40} defaultValue={conta && dado(conta.nome)} placeholder={t('Nome do banco, por exemplo')} autoFocus={!conta} />}</Campo>
      <Campo nome="tipo" rotulo={t('Tipo')} erro={erro}>{(p) => <Selecao {...p} inicial={conta?.tipo} grupos={[{ opcoes: Object.entries(TIPOS).map(([valor, [nome]]) => ({ valor, nome: t(nome) })) }]} />}</Campo>
      <Campo nome="saldo" rotulo={t('Saldo de hoje')} erro={erro} dica={conta ? t('Se estiver diferente do banco, digite o valor certo. A diferença não vira gasto.') : t('Quanto há nesta conta agora. Use o sinal de menos se estiver negativa.')}>
        {({ name, ...p }) => <EntradaDeValor {...p} name={name} inicial={conta?.saldo ?? 0} negativo />}
      </Campo>
      <EscolhaDeCor inicial={conta?.cor} />
      <Interruptor name="somar" rotulo={t('Somar no saldo do Início')} detalhe={t('Desligue para dinheiro que você não usa no dia a dia.')} inicial={conta ? conta.somar === 1 : true} />
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {conta && !conta.arquivada && !unica && (conta.usos > 0
          ? <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => arquivarConta(conta.id, true), { aoConcluir: aoFechar })}>{t('Arquivar')}</button>
          : <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => apagarConta(conta.id), { aoConcluir: aoFechar })}>{t('Apagar')}</button>)}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}
