'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { apagarCategoria, salvarCategoria } from '@/acoes/cadastros';
import type { Categoria } from '@/banco/tipos';
import { Selo } from './icone';
import { Campo, Confirmar, ErroGeral, EscolhaDeCor, EscolhaDeIcone, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao, opcoesDe } from './selecao';

export function NovaCategoria() {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao botao-primario" onClick={() => setAberta(true)}><Plus size={18} aria-hidden />{t('Nova categoria')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Nova categoria')}><Formulario aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

export function CategoriaLinha({ categoria: c, outras }: { categoria: Categoria; outras: Categoria[] }) {
  const x = useTextos();
  const { t, dado } = x;
  const [aberta, setAberta] = useState(false);
  const [apagando, setApagando] = useState(false);
  const [destino, setDestino] = useState('');
  return (
    <li className="linha">
      <Selo icone={c.icone} cor={c.cor} />
      <div className="linha-texto">
        <button type="button" onClick={() => setAberta(true)}>{dado(c.nome)}</button>
        <small>{c.usos === 0 ? t('Sem lançamentos') : c.usos === 1 ? t('1 lançamento') : t('{n} lançamentos', { n: c.usos })}</small>
      </div>
      <button type="button" className="botao botao-p" onClick={() => setAberta(true)}>{t('Editar')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Editar categoria')}><Formulario categoria={c} aoFechar={() => setAberta(false)} aoApagar={() => { setAberta(false); setApagando(true); }} /></Janela>
      <Confirmar aberta={apagando} aoFechar={() => setApagando(false)} titulo={t('Apagar {nome}?', { nome: dado(c.nome) })} botao={t('Apagar')} acao={() => apagarCategoria(c.id, destino ? Number(destino) : null)}>
        {c.usos === 0 ? <p>{t('Nenhum lançamento usa esta categoria.')}</p> : (
          <div className="campo">
            <label htmlFor={`destino-${c.id}`}>{t('Para onde vão os {n} lançamentos?', { n: c.usos })}</label>
            <Selecao id={`destino-${c.id}`} valor={destino} aoMudar={setDestino} grupos={[{ opcoes: [{ valor: '', nome: t('Deixar sem categoria') }, ...opcoesDe(outras, x)] }]} />
          </div>
        )}
      </Confirmar>
    </li>
  );
}

function Formulario({ categoria: c, aoFechar, aoApagar }: { categoria?: Categoria; aoFechar: () => void; aoApagar?: () => void }) {
  const { t, dado } = useTextos();
  const [tipo, setTipo] = useState<'saida' | 'entrada'>('saida');
  const { enviar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarCategoria, aoFechar)}>
      {c ? <input type="hidden" name="id" value={c.id} /> : (
        <>
          <input type="hidden" name="tipo" value={tipo} />
          <div className="segmentos" role="group" aria-label={t('Tipo')}>
            <button type="button" aria-pressed={tipo === 'saida'} onClick={() => setTipo('saida')}>{t('Gasto')}</button>
            <button type="button" aria-pressed={tipo === 'entrada'} onClick={() => setTipo('entrada')}>{t('Entrada')}</button>
          </div>
        </>
      )}
      <Campo nome="nome" rotulo={t('Nome')} erro={erro}>{(p) => <input {...p} className="entrada" maxLength={40} defaultValue={c && dado(c.nome)} autoFocus={!c} />}</Campo>
      <EscolhaDeIcone inicial={c?.icone} />
      <EscolhaDeCor inicial={c?.cor} />
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {aoApagar && <button type="button" className="botao esquerda" onClick={aoApagar}>{t('Apagar')}</button>}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}
