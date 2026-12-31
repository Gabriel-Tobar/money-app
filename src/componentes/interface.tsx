'use client';

import { X } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { startTransition, useId, useLayoutEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';
import type { Resultado } from '@/lib/campos';
import type { Chave } from '@/lib/idioma';
import { CORES } from '@/banco/padroes';
import { NOMES_DOS_ICONES } from '@/lib/icones';
import { useAvisos } from './avisos';
import { Icone } from './icone';
import { useTextos } from './textos';

export type Erro = { erro: string; campo?: string };

type Opcoes<T> = {
  aoConcluir?: (dados?: T) => void;
  desfazer?: () => Promise<Resultado>;
  errosEmAviso?: boolean;
  /** Conclui assim que a resposta chega, sem esperar a página atualizada. */
  naHora?: boolean;
  /** Muda a tela antes da resposta. Vale para estado de `useOptimistic`, que se desfaz sozinho se der errado. */
  jaMostrar?: () => void;
  /** Aviso que fica na tela enquanto o servidor trabalha. O resultado, bom ou ruim, entra no lugar dele. */
  andamento?: Chave;
  /** Devolve `true` quando a própria tela já mostra o erro. */
  aoFalhar?: (erro: Erro) => boolean;
};

/** Roda uma ação do servidor cuidando de espera, erro e aviso. */
export function useAcao() {
  const { t } = useTextos();
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<Erro | null>(null);
  const { avisar, tirar } = useAvisos();

  function executar<T>(acao: () => Promise<Resultado<T>>, opcoes: Opcoes<T> = {}) {
    setErro(null);
    const lugar = opcoes.andamento && avisar(t(opcoes.andamento), { tipo: 'andamento' });
    iniciar(async () => {
      opcoes.jaMostrar?.();
      let r: Resultado<T>;
      try {
        r = await acao();
      } catch (e) {
        try {
          unstable_rethrow(e);
        } catch (desvio) {
          if (lugar) tirar(lugar);
          throw desvio;
        }
        r = { ok: false, erro: 'Não deu para concluir agora. Confira a conexão e tente de novo.' };
      }
      if (!r.ok) {
        const falha = { erro: t(r.erro, r.troca), campo: r.campo };
        if (opcoes.aoFalhar?.(falha)) {
          if (lugar) tirar(lugar);
        } else if (lugar || opcoes.errosEmAviso) avisar(falha.erro, { tipo: 'erro' }, lugar);
        else setErro(falha);
        return;
      }
      const concluir = () => {
        if (r.ok && r.mensagem) {
          const { desfazer } = opcoes;
          avisar(t(r.mensagem, r.troca), desfazer && { acao: { rotulo: t('Desfazer'), fazer: () => executar(desfazer, { errosEmAviso: true }) } }, lugar);
        } else if (lugar) tirar(lugar);
        if (r.ok) opcoes.aoConcluir?.(r.dados);
      };
      // A página atualizada chega um pouco depois da resposta, e mais ainda se outra pessoa estiver salvando.
      // Aviso e fechamento da janela esperam por ela: "Cartão criado" só aparece com o cartão já na lista.
      if (opcoes.naHora) concluir();
      else startTransition(concluir);
    });
  }
  const enviar = <T,>(acao: (fd: FormData) => Promise<Resultado<T>>, aoConcluir?: (dados?: T) => void, naHora?: boolean) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    executar(() => acao(fd), { aoConcluir, naHora });
  };
  return { pendente, erro, executar, enviar, limparErro: () => setErro(null) };
}

export function Janela({ aberta, aoFechar, titulo, tamanho, children }: { aberta: boolean; aoFechar: () => void; titulo: string; tamanho?: 'larga' | 'estreita' | 'lancar'; children: ReactNode }) {
  const { t } = useTextos();
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const cliqueNoFundo = useRef(false);
  const [abriu, setAbriu] = useState(false);
  useLayoutEffect(() => {
    if (aberta && !ref.current!.open) ref.current!.showModal();
    setAbriu(aberta);
  }, [aberta]);
  if (!aberta) return null;
  // O campo com autoFocus só recebe o cursor se entrar com a janela já aberta. No celular isso chama o teclado,
  // e a única janela desenhada para dividir a tela com ele é a de lançar.
  const mostrar = abriu || (tamanho !== 'lancar' && matchMedia('(pointer: coarse)').matches);
  return (
    <dialog
      ref={ref}
      className={`janela ${tamanho ?? ''}`}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onPointerDown={(e) => { cliqueNoFundo.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (cliqueNoFundo.current && e.target === e.currentTarget) aoFechar(); }}
    >
      <div className="janela-topo">
        <h2 id={idTitulo}>{titulo}</h2>
        <button type="button" className="botao-icone" onClick={aoFechar} aria-label={t('Fechar')}><X size={20} /></button>
      </div>
      <div className="janela-corpo">{mostrar && children}</div>
    </dialog>
  );
}

export function Campo({ nome, rotulo, erro, dica, opcional, children }: {
  nome: string; rotulo: ReactNode; erro?: Erro | null; dica?: ReactNode; opcional?: boolean;
  children: (p: { id: string; name: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}) {
  const { t } = useTextos();
  const id = useId();
  const comErro = erro?.campo === nome;
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}{opcional && <span className="opcional"> {t('(opcional)')}</span>}</label>
      {children({ id, name: nome, 'aria-invalid': comErro, 'aria-describedby': comErro || dica ? `${id}-ajuda` : undefined })}
      {comErro ? <span className="erro" id={`${id}-ajuda`} role="alert">{erro.erro}</span> : dica ? <span className="dica" id={`${id}-ajuda`}>{dica}</span> : null}
    </div>
  );
}

export const ErroGeral = ({ erro }: { erro: Erro | null }) => (erro && !erro.campo ? <p className="erro-geral" role="alert">{erro.erro}</p> : null);

/** Valor em reais que se digita da direita para a esquerda, como no app do banco. */
export function EntradaDeValor({ name, valor, inicial = 0, aoMudar, negativo, ...resto }: {
  name: string; valor?: number; inicial?: number; aoMudar?: (centavos: number) => void; negativo?: boolean;
  id?: string; autoFocus?: boolean; 'aria-invalid'?: boolean; 'aria-describedby'?: string;
}) {
  const { formatarNumero } = useTextos();
  const [interno, setInterno] = useState(inicial);
  const atual = valor ?? interno;
  return (
    <div className="com-prefixo">
      <span>R$</span>
      <input
        {...resto}
        className="entrada"
        inputMode={negativo ? 'text' : 'numeric'}
        autoComplete="off"
        value={formatarNumero(atual)}
        onChange={(e) => {
          const t = e.target.value;
          const digitos = Number(t.replace(/\D/g, '').slice(0, 12));
          const sinais = (t.match(/[-−]/g) ?? []).length;
          const n = negativo && sinais % 2 === 1 ? -digitos : digitos;
          setInterno(n);
          aoMudar?.(n);
        }}
        onFocus={(e) => { const alvo = e.target; requestAnimationFrame(() => alvo.setSelectionRange(alvo.value.length, alvo.value.length)); }}
      />
      <input type="hidden" name={name} value={atual} />
    </div>
  );
}

export function Interruptor({ name, rotulo, detalhe, marcado, inicial, aoMudar }: { name: string; rotulo: string; detalhe?: string; marcado?: boolean; inicial?: boolean; aoMudar?: (v: boolean) => void }) {
  return (
    <label className="interruptor">
      <input type="checkbox" name={name} value="1" {...(marcado === undefined ? { defaultChecked: inicial } : { checked: marcado })} onChange={(e) => aoMudar?.(e.target.checked)} />
      <i />
      <span>{rotulo}{detalhe && <small>{detalhe}</small>}</span>
    </label>
  );
}

export function EscolhaDeCor({ inicial }: { inicial?: string }) {
  const { t } = useTextos();
  return (
    <fieldset className="campo">
      <legend className="rotulo" style={{ marginBottom: 6 }}>{t('Cor')}</legend>
      <div className="cores">
        {CORES.map((c, i) => (
          <label key={c}><input type="radio" name="cor" value={c} defaultChecked={c === (inicial ?? CORES[0])} aria-label={t('Cor {n}', { n: i + 1 })} /><i style={{ background: c }} /></label>
        ))}
      </div>
    </fieldset>
  );
}

export function EscolhaDeIcone({ inicial }: { inicial?: string }) {
  const { t } = useTextos();
  return (
    <fieldset className="campo">
      <legend className="rotulo" style={{ marginBottom: 6 }}>{t('Ícone')}</legend>
      <div className="icones">
        {NOMES_DOS_ICONES.map((n) => (
          <label key={n}><input type="radio" name="icone" value={n} defaultChecked={n === (inicial ?? 'etiqueta')} aria-label={n} /><i><Icone nome={n} tamanho={18} /></i></label>
        ))}
      </div>
    </fieldset>
  );
}

/** Pergunta antes de apagar. */
export function Confirmar({ aberta, aoFechar, titulo, children, botao, acao, aoConcluir }: {
  aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode; botao: string; acao: () => Promise<Resultado>; aoConcluir?: () => void;
}) {
  const { t } = useTextos();
  const { pendente, erro, executar } = useAcao();
  return (
    <Janela aberta={aberta} aoFechar={aoFechar} titulo={titulo} tamanho="estreita">
      <div>{children}</div>
      <ErroGeral erro={erro} />
      <div className="janela-pe">
        <button type="button" className="botao" onClick={aoFechar}>{t('Cancelar')}</button>
        <button type="button" className="botao botao-perigo" disabled={pendente} onClick={() => executar(acao, { aoConcluir: () => { aoFechar(); aoConcluir?.(); } })}>{botao}</button>
      </div>
    </Janela>
  );
}
