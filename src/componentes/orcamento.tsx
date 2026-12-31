'use client';

import { Pencil, Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { apagarOrcamento, salvarLimiteDoMes, salvarOrcamento, tirarLimiteDoMes } from '@/acoes/cadastros';
import type { Orcamento } from '@/banco/tipos';
import { Campo, EntradaDeValor, ErroGeral, Janela, useAcao } from './interface';
import { useTextos } from './textos';
import { Selecao, opcoesDe } from './selecao';

type Livre = { id: number; nome: string; icone?: string; cor?: string };

export function DefinirLimite({ atual, categorias, medias, discreto }: { atual?: Orcamento; categorias: Livre[]; medias: Record<number, number>; discreto?: boolean }) {
  const { t, dado } = useTextos();
  const [aberta, setAberta] = useState(false);
  const fechar = () => setAberta(false);
  const abrir = () => setAberta(true);
  return (
    <>
      {atual ? <button type="button" className="botao-icone" onClick={abrir} aria-label={t('Editar limite de {nome}', { nome: dado(atual.nome) })}><Pencil size={16} /></button>
        : discreto ? <button type="button" className="botao botao-p" onClick={abrir}>{t('Definir limite')}</button>
        : <button type="button" className="botao botao-primario" onClick={abrir}><Plus size={18} aria-hidden />{t('Definir limite')}</button>}
      <Janela aberta={aberta} aoFechar={fechar} titulo={atual ? t('Limite de {nome}', { nome: dado(atual.nome) }) : t('Definir limite')} tamanho="estreita">
        <Formulario atual={atual} categorias={categorias} medias={medias} aoFechar={fechar} />
      </Janela>
    </>
  );
}

function Formulario({ atual, categorias, medias, aoFechar }: { atual?: Orcamento; categorias: Livre[]; medias: Record<number, number>; aoFechar: () => void }) {
  const x = useTextos();
  const { t, dado, formatar } = x;
  const [categoria, setCategoria] = useState(atual?.categoria_id ?? categorias[0]?.id);
  const [valor, setValor] = useState(atual?.valor ?? 0);
  const { enviar, executar, erro, pendente } = useAcao();
  const media = medias[categoria] ?? 0;
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarOrcamento, aoFechar)}>
      {categorias.length > 1
        ? <Campo nome="categoria" rotulo={t('Categoria')} erro={erro}>{(p) => <Selecao {...p} valor={String(categoria)} aoMudar={(v) => setCategoria(Number(v))} grupos={[{ opcoes: opcoesDe(categorias, x) }]} />}</Campo>
        : <input type="hidden" name="categoria" value={categoria} />}
      <Campo nome="valor" rotulo={atual || categorias.length > 1 ? t('Limite por mês') : t('Limite por mês para {nome}', { nome: dado(categorias[0]?.nome ?? '') })} erro={erro} dica={t('Vale para todos os meses.')}>
        {({ name, ...p }) => <EntradaDeValor {...p} name={name} valor={valor} aoMudar={setValor} />}
      </Campo>
      {media > 0 && <p>{t('Nos últimos três meses, a média foi de {valor}.', { valor: formatar(media) })} <button type="button" className="botao-texto" onClick={() => setValor(media)}>{t('Usar a média')}</button></p>}
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {atual && <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(() => apagarOrcamento(atual.id), { aoConcluir: aoFechar })}>{t('Remover limite')}</button>}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}

export function MudarLimiteDoMes({ atual, media, children }: { atual?: number; media: number; children: ReactNode }) {
  const { t, formatar } = useTextos();
  const [aberta, setAberta] = useState(false);
  const [valor, setValor] = useState(atual ?? 0);
  const { enviar, executar, erro, pendente } = useAcao();
  const abrir = () => { setValor(atual ?? 0); setAberta(true); };
  const fechar = () => setAberta(false);
  return (
    <>
      {atual ? <button type="button" className="botao-icone" onClick={abrir} aria-label={t('Mudar o limite do mês')}>{children}</button>
        : <button type="button" className="botao botao-primario" onClick={abrir}>{children}</button>}
      <Janela aberta={aberta} aoFechar={fechar} titulo={t('Limite do mês')} tamanho="estreita">
        <form className="campos" noValidate onSubmit={enviar(salvarLimiteDoMes, fechar)}>
          <Campo nome="valor" rotulo={t('Gastar até')} erro={erro} dica={t('Conta todos os gastos, de contas e cartões. Vale para todos os meses.')}>
            {({ name, ...p }) => <EntradaDeValor {...p} name={name} valor={valor} aoMudar={setValor} autoFocus />}
          </Campo>
          {media > 0 && <p>{t('Nos últimos três meses, a média foi de {valor}.', { valor: formatar(media) })} <button type="button" className="botao-texto" onClick={() => setValor(media)}>{t('Usar a média')}</button></p>}
          <ErroGeral erro={erro} />
          <div className="janela-pe">
            {atual && <button type="button" className="botao esquerda" disabled={pendente} onClick={() => executar(tirarLimiteDoMes, { aoConcluir: fechar })}>{t('Remover limite')}</button>}
            <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
          </div>
        </form>
      </Janela>
    </>
  );
}
