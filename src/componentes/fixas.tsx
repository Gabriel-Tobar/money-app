'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { alternarRecorrencia, removerRecorrencia, salvarRecorrencia } from '@/acoes/cadastros';
import type { Recorrencia } from '@/banco/tipos';
import { diaDoMes } from '@/lib/datas';
import type { Textos } from '@/lib/idioma';
import { Selo } from './icone';
import { Campo, Confirmar, EntradaDeValor, ErroGeral, Janela, useAcao } from './interface';
import { useLancamento } from './lancamento';
import { useTextos } from './textos';
import { Selecao, gruposDeOrigem, opcoesDe } from './selecao';
import { CampoDeData } from './calendario';

export function NovaFixa({ hoje }: { hoje: string }) {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao botao-primario" onClick={() => setAberta(true)}><Plus size={18} aria-hidden />{t('Nova conta fixa')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Nova conta fixa')}><Formulario hoje={hoje} aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

const quando = (r: Recorrencia, { t, diaDaSemana, diaPorExtenso }: Textos) =>
  r.frequencia === 'semanal' ? t('Toda semana, {dia}', { dia: diaDaSemana(r.inicio) })
  : r.frequencia === 'anual' ? t('Todo ano, em {dia}', { dia: diaPorExtenso(r.inicio, r.inicio) })
  : t('Todo mês, dia {dia}', { dia: diaDoMes(r.inicio) });

export function FixaLinha({ r, hoje }: { r: Recorrencia; hoje: string }) {
  const x = useTextos();
  const { t, dado, formatar, diaCompleto, distancia } = x;
  const [aberta, setAberta] = useState(false);
  const [apagando, setApagando] = useState(false);
  const { executar, pendente } = useAcao();
  return (
    <li className="linha">
      <Selo icone={r.categoria_icone ?? 'etiqueta'} cor={r.categoria_cor ?? '#8a948f'} />
      <div className="linha-texto">
        <button type="button" onClick={() => setAberta(true)}>{r.descricao}</button>
        <small>{quando(r, x)}, {dado(r.origem_nome)}{r.fim && `, ${t('até {dia}', { dia: diaCompleto(r.fim) })}`}</small>
      </div>
      <div className={`linha-valor num ${r.tipo === 'entrada' ? 'entrada-cor' : ''}`}>{r.tipo === 'entrada' && '+'}{formatar(r.valor)}{r.ativa === 1 && <small>{r.proxima ? distancia(r.proxima, hoje) : t('encerrada')}</small>}</div>
      <button type="button" className="botao botao-p" disabled={pendente} onClick={() => executar(() => alternarRecorrencia(r.id, !r.ativa), { errosEmAviso: true })}>{r.ativa ? t('Pausar') : t('Retomar')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Editar conta fixa')}><Formulario r={r} hoje={hoje} aoFechar={() => setAberta(false)} aoApagar={() => { setAberta(false); setApagando(true); }} /></Janela>
      <Confirmar aberta={apagando} aoFechar={() => setApagando(false)} titulo={t('Apagar conta fixa?')} botao={t('Apagar')} acao={() => removerRecorrencia(r.id)}><p>{t('{nome} deixa de ser lançada. O que já foi pago continua no histórico.', { nome: r.descricao })}</p></Confirmar>
    </li>
  );
}

function Formulario({ r, hoje, aoFechar, aoApagar }: { r?: Recorrencia; hoje: string; aoFechar: () => void; aoApagar?: () => void }) {
  const x = useTextos();
  const { t } = x;
  const { dados } = useLancamento();
  const [tipo, setTipo] = useState<'saida' | 'entrada'>(r?.tipo ?? 'saida');
  const { enviar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarRecorrencia, aoFechar)}>
      {r && <input type="hidden" name="id" value={r.id} />}
      <input type="hidden" name="tipo" value={tipo} />
      <div className="segmentos" role="group" aria-label={t('Tipo')}>
        <button type="button" aria-pressed={tipo === 'saida'} onClick={() => setTipo('saida')}>{t('Gasto')}</button>
        <button type="button" aria-pressed={tipo === 'entrada'} onClick={() => setTipo('entrada')}>{t('Entrada')}</button>
      </div>
      <div className="dupla">
        <Campo nome="descricao" rotulo={t('Nome')} erro={erro}>{(p) => <input {...p} className="entrada" maxLength={80} defaultValue={r?.descricao} autoFocus={!r} />}</Campo>
        <Campo nome="valor" rotulo={t('Valor')} erro={erro}>{({ name, ...p }) => <EntradaDeValor {...p} name={name} inicial={r?.valor ?? 0} />}</Campo>
        <Campo nome="frequencia" rotulo={t('Repete')} erro={erro}>
          {(p) => <Selecao {...p} inicial={r?.frequencia} grupos={[{ opcoes: [{ valor: 'mensal', nome: t('Todo mês') }, { valor: 'semanal', nome: t('Toda semana') }, { valor: 'anual', nome: t('Todo ano') }] }]} />}
        </Campo>
        <Campo nome="inicio" rotulo={r ? t('Primeira data') : t('Próxima data')} erro={erro}>{(p) => <CampoDeData {...p} inicial={r?.inicio ?? hoje} />}</Campo>
        <Campo nome="origem" rotulo={tipo === 'entrada' ? t('Entra em') : t('Pago com')} erro={erro}>
          {(p) => <Selecao key={tipo} {...p} inicial={r ? (r.cartao_id ? `cartao:${r.cartao_id}` : `conta:${r.conta_id}`) : undefined} grupos={gruposDeOrigem(dados.contas, tipo === 'saida' ? dados.cartoes : [], x)} />}
        </Campo>
        <Campo nome="categoria" rotulo={t('Categoria')} erro={erro}>
          {(p) => <Selecao key={tipo} {...p} inicial={String(r?.categoria_id ?? '')} grupos={[{ opcoes: [{ valor: '', nome: t('Sem categoria') }, ...opcoesDe(dados.categorias.filter((c) => c.tipo === tipo), x)] }]} />}
        </Campo>
      </div>
      <Campo nome="fim" rotulo={t('Termina em')} opcional erro={erro} dica={r ? t('As mudanças valem de hoje em diante. O que já foi pago não muda.') : undefined}>{(p) => <CampoDeData {...p} inicial={r?.fim ?? ''} />}</Campo>
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {aoApagar && <button type="button" className="botao esquerda" onClick={aoApagar}>{t('Apagar')}</button>}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}
