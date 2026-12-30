'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { apagarMeta, apagarMovimentoDaMeta, movimentarMeta, salvarMeta } from '@/acoes/cadastros';
import type { Meta } from '@/banco/tipos';
import { mesDe, mesesEntre } from '@/lib/datas';
import type { Textos } from '@/lib/idioma';
import { Selo } from './icone';
import { Campo, Confirmar, EntradaDeValor, ErroGeral, EscolhaDeCor, EscolhaDeIcone, Janela, useAcao } from './interface';
import { Etiqueta, Medidor } from './pagina';
import { useTextos } from './textos';
import { CampoDeData } from './calendario';

type Movimento = { id: number; valor: number; data: string };

export function NovaMeta() {
  const { t } = useTextos();
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button type="button" className="botao botao-primario" onClick={() => setAberta(true)}><Plus size={18} aria-hidden />{t('Nova meta')}</button>
      <Janela aberta={aberta} aoFechar={() => setAberta(false)} titulo={t('Nova meta')}><Formulario aoFechar={() => setAberta(false)} /></Janela>
    </>
  );
}

function plano(m: Meta, hoje: string, { t, formatar, nomeDoMes }: Textos): string {
  const falta = m.valor - m.guardado;
  if (falta <= 0) return t('Você chegou lá.');
  if (!m.prazo) return t('Faltam {valor}.', { valor: formatar(falta) });
  if (m.prazo < hoje) return t('Faltam {valor}. O prazo era {mes}.', { valor: formatar(falta), mes: nomeDoMes(mesDe(m.prazo)) });
  const meses = Math.max(1, mesesEntre(mesDe(hoje), mesDe(m.prazo)));
  return t('Guarde {valor} por mês para chegar em {mes}.', { valor: formatar(Math.ceil(falta / meses)), mes: nomeDoMes(mesDe(m.prazo)) });
}

export function MetaFolha({ meta: m, hoje, movimentos }: { meta: Meta; hoje: string; movimentos: Movimento[] }) {
  const x = useTextos();
  const { t, formatar, comSinal, porcento, diaCompleto } = x;
  const [janela, setJanela] = useState<'guardar' | 'retirar' | 'editar' | 'historico' | null>(null);
  const [apagando, setApagando] = useState(false);
  const { enviar, erro, pendente, limparErro } = useAcao();
  const { executar } = useAcao();
  const fechar = () => { setJanela(null); limparErro(); };
  const pronta = m.guardado >= m.valor;
  return (
    <section className="folha c6">
      <div className="linha" style={{ padding: 0, marginBottom: 16 }}>
        <Selo icone={m.icone} cor={m.cor} tamanho={46} />
        <div className="linha-texto"><strong style={{ fontSize: 17 }}>{m.nome}</strong><small>{plano(m, hoje, x)}</small></div>
        <button type="button" className="botao-icone" onClick={() => setJanela('editar')} aria-label={t('Editar {nome}', { nome: m.nome })}><Pencil size={17} /></button>
      </div>
      <div className="par" style={{ marginBottom: 8 }}>
        <span className="num" style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.02em' }}>{formatar(m.guardado)}</span>
        {pronta ? <Etiqueta tom="bom">{t('Concluída')}</Etiqueta> : <span className="num">{porcento(Math.floor((m.guardado / m.valor) * 100) / 100)}</span>}
      </div>
      <Medidor valor={m.guardado} total={m.valor} rotulo={m.nome} />
      <div className="par leve" style={{ marginTop: 6 }}><span className="num">{t('de {valor}', { valor: formatar(m.valor) })}</span></div>
      <div className="topo-acoes" style={{ marginTop: 16 }}>
        <button type="button" className="botao botao-suave botao-p" onClick={() => setJanela('guardar')}>{t('Guardar')}</button>
        {m.guardado > 0 && <button type="button" className="botao botao-p" onClick={() => setJanela('retirar')}>{t('Retirar')}</button>}
        {movimentos.length > 0 && <button type="button" className="botao-texto" style={{ marginLeft: 'auto', fontSize: 14 }} onClick={() => setJanela('historico')}>{t('Histórico')}</button>}
      </div>

      <Janela aberta={janela === 'guardar' || janela === 'retirar'} aoFechar={fechar} titulo={janela === 'retirar' ? t('Retirar de {nome}', { nome: m.nome }) : t('Guardar para {nome}', { nome: m.nome })} tamanho="estreita">
        <form className="campos" noValidate onSubmit={enviar(movimentarMeta, fechar)}>
          <input type="hidden" name="id" value={m.id} />
          <input type="hidden" name="sentido" value={janela ?? ''} />
          <Campo nome="valor" rotulo={t('Valor')} erro={erro} dica={janela === 'retirar' ? t('Há {valor} guardados.', { valor: formatar(m.guardado) }) : t('Não mexe no saldo das contas.')}>{({ name, ...p }) => <EntradaDeValor {...p} name={name} autoFocus />}</Campo>
          <Campo nome="data" rotulo={t('Data')} erro={erro}>{(p) => <CampoDeData {...p} inicial={hoje} />}</Campo>
          <ErroGeral erro={erro} />
          <div className="janela-pe"><button className="botao botao-primario" disabled={pendente}>{janela === 'retirar' ? t('Retirar') : t('Guardar')}</button></div>
        </form>
      </Janela>
      <Janela aberta={janela === 'historico'} aoFechar={fechar} titulo={m.nome} tamanho="estreita">
        <ul className="lista">
          {movimentos.map((v) => (
            <li key={v.id} className="linha">
              <div className="linha-texto"><strong>{v.valor > 0 ? t('Guardado') : t('Retirado')}</strong><small>{diaCompleto(v.data)}</small></div>
              <div className="linha-valor num">{comSinal(v.valor)}</div>
              <button type="button" className="botao-icone" aria-label={t('Apagar movimento')} onClick={() => executar(() => apagarMovimentoDaMeta(v.id), { errosEmAviso: true })}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      </Janela>
      <Janela aberta={janela === 'editar'} aoFechar={fechar} titulo={t('Editar meta')}><Formulario meta={m} aoFechar={fechar} aoApagar={() => { fechar(); setApagando(true); }} /></Janela>
      <Confirmar aberta={apagando} aoFechar={() => setApagando(false)} titulo={t('Apagar meta?')} botao={t('Apagar')} acao={() => apagarMeta(m.id)}><p>{t('{nome} e o histórico do que foi guardado nela serão apagados. O saldo das contas não muda.', { nome: m.nome })}</p></Confirmar>
    </section>
  );
}

function Formulario({ meta: m, aoFechar, aoApagar }: { meta?: Meta; aoFechar: () => void; aoApagar?: () => void }) {
  const { t } = useTextos();
  const { enviar, erro, pendente } = useAcao();
  return (
    <form className="campos" noValidate onSubmit={enviar(salvarMeta, aoFechar)}>
      {m && <input type="hidden" name="id" value={m.id} />}
      <Campo nome="nome" rotulo={t('O que você quer realizar?')} erro={erro}>{(p) => <input {...p} className="entrada" maxLength={60} defaultValue={m?.nome} autoFocus={!m} />}</Campo>
      <div className="dupla">
        <Campo nome="valor" rotulo={t('Quanto quer juntar')} erro={erro}>{({ name, ...p }) => <EntradaDeValor {...p} name={name} inicial={m?.valor ?? 0} />}</Campo>
        <Campo nome="prazo" rotulo={t('Até quando')} opcional erro={erro}>{(p) => <CampoDeData {...p} inicial={m?.prazo ?? ''} />}</Campo>
      </div>
      <EscolhaDeIcone inicial={m?.icone ?? 'cofre'} />
      <EscolhaDeCor inicial={m?.cor} />
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        {aoApagar && <button type="button" className="botao esquerda" onClick={aoApagar}>{t('Apagar')}</button>}
        <button className="botao botao-primario" disabled={pendente}>{t('Salvar')}</button>
      </div>
    </form>
  );
}
