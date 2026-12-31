'use client';

import { Plus } from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { apagarLancamento, salvarLancamento } from '@/acoes/lancamentos';
import type { Lancamento } from '@/banco/tipos';
import { conferirLancamento } from '@/lib/conferir';
import { dividir } from '@/lib/dinheiro';
import { adivinharCategoria, interpretar } from '@/lib/interpretar';
import { Campo, Confirmar, EntradaDeValor, ErroGeral, Interruptor, Janela, useAcao, type Erro } from './interface';
import { Selo } from './icone';
import { useTextos } from './textos';
import { Selecao, gruposDeOrigem, opcoesDe } from './selecao';
import { CampoDeData } from './calendario';
import { CamposNoCelular } from './lancamento-celular';

export type Tipo = 'saida' | 'entrada' | 'transferencia';
export type OpcaoDeCategoria = { id: number; nome: string; tipo: 'entrada' | 'saida'; icone: string; cor: string };
export type DadosDoLancamento = {
  hoje: string;
  contas: { id: number; nome: string }[];
  cartoes: { id: number; nome: string }[];
  categorias: OpcaoDeCategoria[];
  historico: Record<string, number>;
  origemPadrao: string;
};
type Rascunho = { f: Campos; linha: string; mexidos: Set<keyof Campos> };
type Inicial = { tipo?: Tipo; origem?: string; editar?: Lancamento; rascunho?: Rascunho; erro?: Erro };

const Contexto = createContext<{ dados: DadosDoLancamento; abrir: (inicial?: Inicial) => void } | null>(null);
export const useLancamento = () => useContext(Contexto)!;

export function LancamentoProvider({ dados, children }: { dados: DadosDoLancamento; children: ReactNode }) {
  const { t } = useTextos();
  const [janela, setJanela] = useState<{ inicial: Inicial; vez: number } | null>(null);
  const { executar, pendente } = useAcao();
  const vez = useRef(0);
  const ocupada = useRef(false);
  // O que o servidor recusou enquanto outro lançamento era digitado. Volta para a tela quando a janela fechar.
  const recusados = useRef<Inicial[]>([]);
  const abrir = (inicial: Inicial = {}) => {
    ocupada.current = true;
    setJanela({ inicial, vez: ++vez.current });
  };
  const fechar = () => {
    const recusado = recusados.current.shift();
    if (recusado) return abrir(recusado);
    ocupada.current = false;
    setJanela(null);
  };

  /** A janela fecha na hora e o servidor trabalha por trás. Se ele recusar, ela volta com tudo que foi digitado. */
  const salvar = (fd: FormData, preenchido: Inicial, repetir: boolean) => {
    if (repetir) abrir({ tipo: preenchido.rascunho!.f.tipo, origem: preenchido.rascunho!.f.origem });
    else fechar();
    executar(() => salvarLancamento(fd), {
      andamento: 'Salvando',
      aoFalhar: (erro) => {
        const volta = { ...preenchido, erro };
        if (ocupada.current) { recusados.current.push(volta); return false; }
        abrir(volta);
        return true;
      },
    });
  };
  // Fechar a página no meio do salvamento perderia o lançamento: o navegador pergunta antes.
  useEffect(() => {
    if (!pendente) return;
    const segurar = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', segurar);
    return () => removeEventListener('beforeunload', segurar);
  }, [pendente]);

  // Tecla N abre o lançamento de qualquer tela.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if ((e.target as HTMLElement).closest('input, textarea, dialog, [popover], [role=combobox], [contenteditable]') || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      abrir();
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, []);

  const editando = janela?.inicial.editar;
  return (
    <Contexto value={{ dados, abrir }}>
      {children}
      {janela && (
        <Janela key={janela.vez} aberta aoFechar={fechar} tamanho="lancar" titulo={editando ? t('Editar lançamento') : t('Novo lançamento')}>
          <Formulario inicial={janela.inicial} dados={dados} aoFechar={fechar} aoSalvar={salvar} />
        </Janela>
      )}
    </Contexto>
  );
}

export function NovoLancamento({ inicial, rotulo, suave }: { inicial?: Inicial; rotulo?: string; suave?: boolean }) {
  const { t } = useTextos();
  const { abrir } = useLancamento();
  return (
    <button type="button" className={suave ? 'botao botao-suave botao-p' : 'botao botao-primario so-desktop'} onClick={() => abrir(inicial)}>
      {!suave && <Plus size={18} aria-hidden />}{rotulo ?? t('Novo lançamento')}{!suave && <kbd>N</kbd>}
    </button>
  );
}

export type Campos = {
  tipo: Tipo; valor: number; descricao: string; data: string; origem: string; destino: string; categoria: string;
  repete: string; parcelas: number; pago: boolean; observacao: string;
};

const origemDe = (l: Lancamento) => (l.cartao_id ? `cartao:${l.cartao_id}` : `conta:${l.conta_id}`);

const CELULAR = '(max-width: 640px)';
const useCelular = () => useSyncExternalStore(
  (mudou) => { const m = matchMedia(CELULAR); m.addEventListener('change', mudou); return () => m.removeEventListener('change', mudou); },
  () => matchMedia(CELULAR).matches, () => false,
);

function Formulario({ inicial, dados, aoFechar, aoSalvar }: {
  inicial: Inicial; dados: DadosDoLancamento; aoFechar: () => void; aoSalvar: (fd: FormData, preenchido: Inicial, repetir: boolean) => void;
}) {
  const x = useTextos();
  const { t, formatar } = x;
  const editar = inicial.editar;
  const primeiraConta = dados.contas[0] ? `conta:${dados.contas[0].id}` : '';
  const padrao = useMemo<Campos>(() => editar
    ? {
        tipo: editar.tipo as Tipo, valor: editar.valor, descricao: editar.descricao, data: editar.data, origem: origemDe(editar), destino: String(editar.conta_destino_id ?? ''),
        categoria: String(editar.categoria_id ?? ''), repete: 'nao', parcelas: 2, pago: editar.pago_em !== null, observacao: editar.observacao ?? '',
      }
    : {
        tipo: inicial.tipo ?? 'saida', valor: 0, descricao: '', data: dados.hoje,
        origem: inicial.origem ?? (inicial.tipo && inicial.tipo !== 'saida' ? primeiraConta : dados.origemPadrao || primeiraConta), destino: '', categoria: '',
        repete: 'nao', parcelas: 2, pago: true, observacao: '',
      }, [editar, inicial, dados, primeiraConta]);

  const [f, setF] = useState(inicial.rascunho?.f ?? padrao);
  const [linha, setLinha] = useState(inicial.rascunho?.linha ?? '');
  const [erro, setErro] = useState(inicial.erro ?? null);
  const [apagando, setApagando] = useState(false);
  const mexidos = useRef(inicial.rascunho?.mexidos ?? new Set<keyof Campos>());
  const noCelular = useCelular();
  const form = useRef<HTMLFormElement>(null);
  // Na tela pequena o erro pode estar fora da vista.
  useEffect(() => { if (erro) form.current!.querySelector('[role=alert]')?.scrollIntoView({ block: 'center' }); }, [erro]);

  const ehCartao = f.origem.startsWith('cartao:');
  const estorno = f.tipo === 'entrada' && ehCartao;
  const tipoDaCategoria = f.tipo === 'entrada' && !estorno ? 'entrada' : 'saida';
  const categorias = dados.categorias.filter((c) => c.tipo === tipoDaCategoria);
  const categoria = categorias.find((c) => String(c.id) === f.categoria);

  /** O que a pessoa muda à mão tem prioridade sobre o que foi deduzido. */
  function mudar(troca: Partial<Campos>) {
    setErro(null);
    for (const k of Object.keys(troca) as (keyof Campos)[]) mexidos.current.add(k);
    setF((a) => {
      const n = { ...a, ...troca };
      if (n.tipo === 'transferencia' && n.origem.startsWith('cartao:')) n.origem = primeiraConta;
      if (troca.tipo === 'entrada' && a.tipo !== 'entrada' && n.origem.startsWith('cartao:')) n.origem = primeiraConta;
      if (troca.data && !mexidos.current.has('pago')) n.pago = n.data <= dados.hoje;
      const alvo = n.tipo === 'entrada' && !n.origem.startsWith('cartao:') ? 'entrada' : 'saida';
      if (!mexidos.current.has('categoria') && !editar) n.categoria = String(adivinharCategoria(n.descricao, alvo, dados) ?? '');
      else if (!dados.categorias.some((c) => String(c.id) === n.categoria && c.tipo === alvo)) n.categoria = '';
      return n;
    });
  }

  function escrever(texto: string) {
    setErro(null);
    setLinha(texto);
    const r = interpretar(texto, dados);
    const livre = (k: keyof Campos) => !mexidos.current.has(k);
    setF((a) => {
      const n = { ...a };
      if (livre('tipo')) n.tipo = r.tipo === 'entrada' ? 'entrada' : padrao.tipo;
      if (livre('valor')) n.valor = r.valor ?? 0;
      if (livre('descricao')) n.descricao = r.descricao;
      if (livre('data')) n.data = r.data ?? padrao.data;
      if (livre('origem')) n.origem = r.cartaoId ? `cartao:${r.cartaoId}` : r.contaId ? `conta:${r.contaId}` : n.tipo === 'saida' ? padrao.origem : primeiraConta;
      if (livre('repete')) n.repete = r.parcelas ? 'parcelado' : 'nao';
      if (r.parcelas && livre('parcelas')) n.parcelas = r.parcelas;
      if (livre('pago')) n.pago = n.data <= dados.hoje;
      if (livre('categoria')) n.categoria = n.tipo === 'transferencia' ? '' : String(adivinharCategoria(n.descricao, n.tipo, dados) ?? '');
      return n;
    });
  }

  const aoEnviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    // Só valor e categoria também servem: o lançamento leva o nome da categoria.
    if (!f.descricao.trim() && categoria && f.tipo !== 'transferencia') fd.set('descricao', categoria.nome);
    const falta = conferirLancamento(fd);
    if (falta) {
      setErro({ erro: t(falta.erro), campo: falta.campo });
      return;
    }
    const repetir = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'outro';
    aoSalvar(fd, { ...inicial, rascunho: { f, linha, mexidos: mexidos.current } }, repetir);
  };

  return (
    <>
      <form ref={form} className="campos" noValidate onSubmit={aoEnviar}>
        {editar && <input type="hidden" name="id" value={editar.id} />}
        <input type="hidden" name="tipo" value={f.tipo} />

        {noCelular ? <CamposNoCelular {...{ f, linha, erro, dados, categoria, categorias, estorno, mudar, escrever }} editando={Boolean(editar)} /> : <>
        {!editar && (
          <div className="rapido">
            <label className="so-leitor" htmlFor="linha-rapida">{t('Escreva em uma linha')}</label>
            <input id="linha-rapida" className="entrada" placeholder={t('mercado 52,90 ontem')} autoComplete="off" autoFocus value={linha} onChange={(e) => escrever(e.target.value)} />
            <p className="dica">{t('Escreva em uma linha e tecle Enter, ou preencha abaixo. Também entende “tênis 3x de 120 no cartão” e “recebi 300 dia 10”.')}</p>
          </div>
        )}

        <div className="segmentos" role="group" aria-label={t('Tipo')}>
          {([['saida', t('Gasto')], ['entrada', t('Entrada')], ['transferencia', t('Transferência')]] as const).map(([t, nome]) => (
            <button key={t} type="button" aria-pressed={f.tipo === t} onClick={() => mudar({ tipo: t })}>{nome}</button>
          ))}
        </div>

        <div className="dupla">
          <Campo nome="valor" rotulo={f.repete === 'parcelado' ? t('Valor total') : t('Valor')} erro={erro}>
            {({ name, ...p }) => <EntradaDeValor {...p} name={name} valor={f.valor} aoMudar={(valor) => mudar({ valor })} />}
          </Campo>
          <Campo nome="data" rotulo={t('Data')} erro={erro}>
            {(p) => <CampoDeData {...p} valor={f.data} aoMudar={(data) => mudar({ data })} />}
          </Campo>
        </div>

        <Campo nome="descricao" rotulo={t('Descrição')} erro={erro} opcional={f.tipo === 'transferencia'}>
          {(p) => <input {...p} className="entrada" autoComplete="off" maxLength={80} value={f.descricao} onChange={(e) => mudar({ descricao: e.target.value })} />}
        </Campo>

        {f.tipo === 'transferencia' ? (
          <div className="dupla">
            <Campo nome="conta" rotulo={t('Sai de')} erro={erro}>
              {(p) => <Selecao {...p} valor={f.origem.replace('conta:', '')} aoMudar={(v) => mudar({ origem: `conta:${v}` })} grupos={[{ opcoes: opcoesDe(dados.contas, x) }]} />}
            </Campo>
            <Campo nome="destino" rotulo={t('Vai para')} erro={erro} dica={dados.contas.length < 2 ? t('Crie outra conta em Contas para transferir.') : undefined}>
              {(p) => <Selecao {...p} valor={f.destino} aoMudar={(destino) => mudar({ destino })} grupos={[{ opcoes: [{ valor: '', nome: t('Escolha') }, ...opcoesDe(dados.contas.filter((c) => `conta:${c.id}` !== f.origem), x)] }]} />}
            </Campo>
          </div>
        ) : (
          <>
            <div className="dupla">
              <Campo nome="origem" rotulo={f.tipo === 'entrada' ? t('Entra em') : t('Pago com')} erro={erro} dica={estorno ? t('Estorno: abate da fatura do cartão.') : undefined}>
                {(p) => <Selecao {...p} valor={f.origem} aoMudar={(origem) => mudar({ origem })} grupos={gruposDeOrigem(dados.contas, dados.cartoes, x, f.tipo === 'entrada' ? t('Estorno no cartão') : undefined)} />}
              </Campo>
              <Campo nome="categoria" rotulo={t('Categoria')} erro={erro}>
                {(p) => (
                  <div className="com-selo">
                    <Selo icone={categoria?.icone ?? 'etiqueta'} cor={categoria?.cor ?? '#8a948f'} />
                    <Selecao {...p} valor={f.categoria} aoMudar={(v) => mudar({ categoria: v })} grupos={[{ opcoes: [{ valor: '', nome: t('Sem categoria') }, ...opcoesDe(categorias, x)] }]} />
                  </div>
                )}
              </Campo>
            </div>
            {!editar && (
              <div className="dupla">
                <Campo nome="repete" rotulo={t('Repetição')} erro={erro}>
                  {(p) => (
                    <Selecao {...p} valor={f.repete} aoMudar={(repete) => mudar({ repete })} grupos={[{ opcoes: [
                      { valor: 'nao', nome: t('Só desta vez') }, { valor: 'parcelado', nome: t('Parcelado') }, { valor: 'semanal', nome: t('Toda semana') },
                      { valor: 'mensal', nome: t('Todo mês') }, { valor: 'anual', nome: t('Todo ano') },
                    ] }]} />
                  )}
                </Campo>
                {f.repete === 'parcelado' && (
                  <Campo nome="parcelas" rotulo={t('Parcelas')} erro={erro} dica={f.valor > 0 && f.parcelas >= 2 ? t('{n}x de {valor}', { n: f.parcelas, valor: formatar(dividir(f.valor, f.parcelas)[0]) }) : undefined}>
                    {(p) => <input {...p} type="number" min={2} max={48} className="entrada" value={f.parcelas || ''} onChange={(e) => mudar({ parcelas: Math.trunc(Number(e.target.value)) })} />}
                  </Campo>
                )}
              </div>
            )}
          </>
        )}

        {!(ehCartao && f.tipo !== 'transferencia') && (
          <Interruptor
            name="pago" marcado={f.pago} aoMudar={(pago) => mudar({ pago })}
            rotulo={f.tipo === 'entrada' ? t('Já recebi') : f.tipo === 'transferencia' ? t('Já transferi') : t('Já paguei')}
            detalhe={f.pago ? undefined : t('Fica em Vencimentos e só mexe no saldo quando você confirmar.')}
          />
        )}

        <details className="mais" open={f.observacao !== '' || undefined}>
          <summary>{t('Observação')}</summary>
          <textarea name="observacao" className="entrada" aria-label={t('Observação')} maxLength={300} value={f.observacao} onChange={(e) => mudar({ observacao: e.target.value })} />
        </details>
        </>}

        <ErroGeral erro={erro} />
        <div className="janela-pe">
          {/* O primeiro botão do formulário é o que o Enter aciona. */}
          <button type="submit" value="salvar" className="botao botao-primario salvar">{t('Salvar')}</button>
          {editar
            ? <button type="button" className="botao esquerda apagar" onClick={() => setApagando(true)}>{t('Apagar')}</button>
            : <button type="submit" value="outro" className="botao">{t('Salvar e lançar outro')}</button>}
        </div>
      </form>
      {editar && <ApagarLancamento lancamento={editar} aberta={apagando} aoFechar={() => setApagando(false)} aoConcluir={aoFechar} />}
    </>
  );
}

export function ApagarLancamento({ lancamento: l, aberta, aoFechar, aoConcluir }: { lancamento: Lancamento; aberta: boolean; aoFechar: () => void; aoConcluir?: () => void }) {
  const { t, dado, formatar } = useTextos();
  const [proximas, setProximas] = useState(false);
  const temProximas = l.parcela_num !== null && l.parcela_total !== null && l.parcela_num < l.parcela_total;
  return (
    <Confirmar
      aberta={aberta} aoFechar={aoFechar} aoConcluir={aoConcluir} acao={() => apagarLancamento(l.id, proximas)}
      titulo={l.tipo === 'fatura' ? t('Desfazer pagamento?') : t('Apagar lançamento?')} botao={l.tipo === 'fatura' ? t('Desfazer') : t('Apagar')}
    >
      <p>
        {dado(l.descricao)}, {formatar(l.valor)}.{' '}
        {l.tipo === 'fatura' ? t('A fatura volta a ficar em aberto e o valor retorna ao saldo da conta.') : l.recorrencia_id ? t('Só este mês é apagado. Para parar de repetir, vá em Contas fixas.') : t('Não dá para desfazer.')}
      </p>
      {temProximas && (
        <div style={{ marginTop: 14 }}>
          <Interruptor name="proximas" rotulo={t('Apagar também as próximas parcelas')} detalhe={t('Da {de}ª até a {ate}ª', { de: l.parcela_num!, ate: l.parcela_total! })} marcado={proximas} aoMudar={setProximas} />
        </div>
      )}
    </Confirmar>
  );
}
