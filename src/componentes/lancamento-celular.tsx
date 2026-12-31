'use client';

import { ArrowRightLeft, CalendarDays, CircleCheck, CreditCard, Landmark, NotebookPen, Repeat, Rows3, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { somarDias } from '@/lib/datas';
import { dividir } from '@/lib/dinheiro';
import { Calendario } from './calendario';
import { useFlutuante } from './flutuante';
import { Selo } from './icone';
import { Campo, EntradaDeValor, Interruptor, type Erro } from './interface';
import type { Campos, DadosDoLancamento, OpcaoDeCategoria, Tipo } from './lancamento';
import { gruposDeOrigem, opcoesDe, Selecao } from './selecao';
import { useTextos } from './textos';

const icone = (I: LucideIcon) => <span className="lancar-icone"><I size={18} strokeWidth={1.8} aria-hidden /></span>;

/** Os campos do lançamento na tela pequena: o valor grande, uma frase e uma lista, sem caixas em volta. */
export function CamposNoCelular({ f, linha, erro, dados, categoria, categorias, estorno, editando, mudar, escrever }: {
  f: Campos; linha: string; erro: Erro | null; dados: DadosDoLancamento; categoria?: OpcaoDeCategoria; categorias: OpcaoDeCategoria[];
  estorno: boolean; editando: boolean; mudar: (troca: Partial<Campos>) => void; escrever: (texto: string) => void;
}) {
  const x = useTextos();
  const { t, formatar, formatarNumero } = x;
  const raiz = useRef<HTMLDivElement>(null);
  useTeclado(raiz);

  const entrada = f.tipo === 'entrada';
  const transferencia = f.tipo === 'transferencia';
  const noCartao = !transferencia && f.origem.startsWith('cartao:');
  const parcelado = !editando && !transferencia && f.repete === 'parcelado';
  const numero = formatarNumero(f.valor);
  const digitos = numero.replace(/\D/g, '').length;
  const nome = f.descricao.trim();
  const ajuda = editando ? null : !linha.trim() ? (transferencia ? null : t('Escreva tudo junto: o que foi, quanto e quando.')) : nome && nome !== linha.trim() ? t('Salva como “{nome}”.', { nome }) : null;
  const semNome = erro?.campo === 'descricao';

  return (
    <>
      <div className="lancar-tipo" role="group" aria-label={t('Tipo')} ref={raiz}>
        {([['saida', t('Gasto')], ['entrada', t('Entrada')], ['transferencia', t('Transferência')]] as [Tipo, string][]).map(([tipo, rotulo]) => (
          <button key={tipo} type="button" aria-pressed={f.tipo === tipo} onClick={() => mudar({ tipo })}>{rotulo}</button>
        ))}
      </div>

      {/* O campo tem a largura do que está escrito, para o R$ ficar encostado no número e os dois no meio da tela. */}
      <div className="lancar-valor" data-tipo={f.tipo} data-vazio={f.valor === 0 || undefined} style={{ '--letras': digitos + (numero.length - digitos) * 0.45, '--corpo': digitos > 9 ? '30px' : digitos > 7 ? '37px' : '46px' } as CSSProperties}>
        <Campo nome="valor" rotulo={parcelado ? t('Valor total') : t('Valor')} erro={erro} dica={parcelado && f.valor > 0 && f.parcelas >= 2 ? t('{n}x de {valor}', { n: f.parcelas, valor: formatar(dividir(f.valor, f.parcelas)[0]) }) : undefined}>
          {({ name, ...p }) => <EntradaDeValor {...p} name={name} valor={f.valor} aoMudar={(valor) => mudar({ valor })} />}
        </Campo>
      </div>

      <div className="lancar-frase">
        <label htmlFor="linha-rapida">{t('O que foi?')}{transferencia && ` ${t('(opcional)')}`}</label>
        {editando
          ? <input id="linha-rapida" className="entrada" autoComplete="off" enterKeyHint="done" maxLength={80} value={f.descricao} aria-invalid={semNome} onChange={(e) => mudar({ descricao: e.target.value })} />
          : <input id="linha-rapida" className="entrada" autoComplete="off" enterKeyHint="done" autoFocus placeholder={transferencia ? undefined : t('mercado 52,90 ontem')} value={linha} aria-invalid={semNome} aria-describedby="linha-ajuda" onChange={(e) => escrever(e.target.value)} />}
        <input type="hidden" name="descricao" value={f.descricao} />
        {semNome ? <p className="erro" id="linha-ajuda" role="alert">{erro.erro}</p> : ajuda && <p className="dica" id="linha-ajuda">{ajuda}</p>}
      </div>

      <div className="lancar-linhas">
        {transferencia ? (
          <>
            <Campo nome="conta" rotulo={<>{icone(Landmark)}{t('Sai de')}</>} erro={erro}>
              {(p) => <Selecao {...p} valor={f.origem.replace('conta:', '')} aoMudar={(v) => mudar({ origem: `conta:${v}` })} grupos={[{ opcoes: opcoesDe(dados.contas, x) }]} />}
            </Campo>
            <Campo nome="destino" rotulo={<>{icone(ArrowRightLeft)}{t('Vai para')}</>} erro={erro} dica={dados.contas.length < 2 ? t('Crie outra conta em Contas para transferir.') : undefined}>
              {(p) => <Selecao {...p} valor={f.destino} aoMudar={(destino) => mudar({ destino })} grupos={[{ opcoes: [{ valor: '', nome: t('Escolha') }, ...opcoesDe(dados.contas.filter((c) => `conta:${c.id}` !== f.origem), x)] }]} />}
            </Campo>
          </>
        ) : (
          <>
            <Campo nome="categoria" rotulo={<><Selo icone={categoria?.icone ?? 'etiqueta'} cor={categoria?.cor ?? '#8a948f'} tamanho={32} />{t('Categoria')}</>} erro={erro}>
              {(p) => <Selecao {...p} valor={f.categoria} aoMudar={(v) => mudar({ categoria: v })} grupos={[{ opcoes: [{ valor: '', nome: t('Sem categoria') }, ...opcoesDe(categorias, x)] }]} />}
            </Campo>
            <Campo nome="origem" rotulo={<>{icone(noCartao ? CreditCard : Landmark)}{entrada ? t('Entra em') : t('Pago com')}</>} erro={erro} dica={estorno ? t('Estorno: abate da fatura do cartão.') : undefined}>
              {(p) => <Selecao {...p} valor={f.origem} aoMudar={(origem) => mudar({ origem })} grupos={gruposDeOrigem(dados.contas, dados.cartoes, x, entrada ? t('Estorno no cartão') : undefined)} />}
            </Campo>
          </>
        )}

        <Campo nome="data" rotulo={<>{icone(CalendarDays)}{t('Quando')}</>} erro={erro}>
          {(p) => <Quando {...p} hoje={dados.hoje} valor={f.data} aoMudar={(data) => mudar({ data })} />}
        </Campo>

        {!editando && !transferencia && (
          <Campo nome="repete" rotulo={<>{icone(Repeat)}{t('Repetição')}</>} erro={erro}>
            {(p) => (
              <Selecao {...p} valor={f.repete} aoMudar={(repete) => mudar({ repete })} grupos={[{ opcoes: [
                { valor: 'nao', nome: t('Só desta vez') }, { valor: 'parcelado', nome: t('Parcelado') }, { valor: 'semanal', nome: t('Toda semana') },
                { valor: 'mensal', nome: t('Todo mês') }, { valor: 'anual', nome: t('Todo ano') },
              ] }]} />
            )}
          </Campo>
        )}
        {parcelado && (
          <Campo nome="parcelas" rotulo={<>{icone(Rows3)}{t('Parcelas')}</>} erro={erro}>
            {(p) => <input {...p} type="number" inputMode="numeric" min={2} max={48} className="entrada" value={f.parcelas || ''} onChange={(e) => mudar({ parcelas: Math.trunc(Number(e.target.value)) })} />}
          </Campo>
        )}

        {!noCartao && (
          <div className="lancar-marcar">
            {icone(CircleCheck)}
            <Interruptor
              name="pago" marcado={f.pago} aoMudar={(pago) => mudar({ pago })}
              rotulo={entrada ? t('Já recebi') : transferencia ? t('Já transferi') : t('Já paguei')}
              detalhe={f.pago ? undefined : t('Fica em Vencimentos e só mexe no saldo quando você confirmar.')}
            />
          </div>
        )}

        <Campo nome="observacao" rotulo={<>{icone(NotebookPen)}{t('Observação')}</>} erro={erro}>
          {(p) => <textarea {...p} className="entrada" rows={1} maxLength={300} placeholder={t('Adicionar')} value={f.observacao} onChange={(e) => mudar({ observacao: e.target.value })} />}
        </Campo>
      </div>
    </>
  );
}

/** Quase todo lançamento é de hoje ou de ontem. Os outros dias ficam no calendário. */
function Quando({ id, name, valor, hoje, aoMudar, ...aria }: {
  id: string; name: string; valor: string; hoje: string; aoMudar: (dia: string) => void; 'aria-invalid'?: boolean; 'aria-describedby'?: string;
}) {
  const { t, diaCurto } = useTextos();
  const calendario = useId();
  const { ancora, aberta, fechar, caixa } = useFlutuante({ largura: 316, altura: 372 });
  const ontem = somarDias(hoje, -1);
  const outro = valor !== hoje && valor !== ontem;
  return (
    <div className="lancar-quando">
      <button type="button" aria-pressed={valor === hoje} onClick={() => aoMudar(hoje)}>{t('Hoje')}</button>
      <button type="button" aria-pressed={valor === ontem} onClick={() => aoMudar(ontem)}>{t('Ontem')}</button>
      <button {...aria} ref={ancora} id={id} type="button" aria-pressed={outro} popoverTarget={calendario} aria-label={outro ? `${t('Abrir calendário')}, ${diaCurto(valor)}` : t('Abrir calendário')}>
        {outro ? diaCurto(valor) : <CalendarDays size={18} aria-hidden />}
      </button>
      <input type="hidden" name={name} value={valor} />
      <div {...caixa} id={calendario} className="flutuante">
        {aberta && <Calendario de={valor || null} ate={valor || null} focar aoEscolher={(dia) => { aoMudar(dia); fechar(); ancora.current?.focus(); }} />}
      </div>
    </div>
  );
}

/** A folha sobe junto com o teclado, para o valor, a frase e o Salvar ficarem à vista ao mesmo tempo. */
function useTeclado(raiz: { current: HTMLElement | null }) {
  useEffect(() => {
    const v = visualViewport;
    const janela = raiz.current?.closest('dialog');
    if (!v || !janela) return;
    let subiu = 0;
    const medir = () => {
      // Quanto da folha, se ela estivesse no pé da tela, ficaria fora da área visível. Com zoom de pinça a conta não vale.
      const coberto = v.scale > 1.01 ? 0 : janela.getBoundingClientRect().bottom + subiu - v.offsetTop - v.height;
      subiu = coberto > 80 ? Math.round(coberto) : 0;
      janela.style.setProperty('--teclado', `${subiu}px`);
      janela.toggleAttribute('data-teclado', subiu > 0);
    };
    medir();
    v.addEventListener('resize', medir);
    v.addEventListener('scroll', medir);
    return () => { v.removeEventListener('resize', medir); v.removeEventListener('scroll', medir); };
  }, [raiz]);
}
