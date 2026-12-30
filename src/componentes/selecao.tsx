'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { Textos } from '@/lib/idioma';
import { normalizar } from '@/lib/interpretar';
import { useFlutuante } from './flutuante';
import { Selo } from './icone';

export type Opcao = { valor: string; nome: string; icone?: string; cor?: string };
export type Grupo = { rotulo?: string; opcoes: Opcao[] };
type Item = { id: number; nome: string };

export const opcoesDe = (lista: (Item & { icone?: string; cor?: string })[], { dado }: Textos): Opcao[] =>
  lista.map(({ id, nome, icone, cor }) => ({ valor: String(id), nome: dado(nome), icone, cor }));

/** Contas e cartões na mesma lista, com o valor no formato "conta:1" ou "cartao:2". */
export const gruposDeOrigem = (contas: Item[], cartoes: Item[], { t, dado }: Textos, rotuloDosCartoes = t('Cartões')): Grupo[] => [
  { rotulo: t('Contas'), opcoes: contas.map((c) => ({ valor: `conta:${c.id}`, nome: dado(c.nome) })) },
  { rotulo: rotuloDosCartoes, opcoes: cartoes.map((c) => ({ valor: `cartao:${c.id}`, nome: c.nome })) },
];

/** Lista de escolha com o desenho do Money, no lugar da que o navegador desenha. Funciona inteira pelo teclado. */
export function Selecao({ id, name, grupos, valor, inicial, aoMudar, disabled, ...aria }: {
  id?: string; name?: string; grupos: Grupo[]; valor?: string; inicial?: string; aoMudar?: (valor: string) => void; disabled?: boolean;
  'aria-label'?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string;
}) {
  const visiveis = grupos.filter((g) => g.opcoes.length > 0);
  const opcoes = visiveis.flatMap((g) => g.opcoes);
  const [interno, setInterno] = useState(inicial);
  const atual = valor ?? interno;
  const escolhida = opcoes.find((o) => o.valor === atual) ?? opcoes[0];
  const [foco, setFoco] = useState(0);
  const { ancora, aberta, abrir, fechar, caixa } = useFlutuante({ altura: 336 });
  const lista = useId();
  const letras = useRef({ texto: '', em: 0 });

  const daEscolhida = Math.max(0, opcoes.indexOf(escolhida));
  useEffect(() => {
    if (!aberta) return;
    // Um quadro depois: antes disso a caixa ainda não está na tela e não há como rolar até o item.
    const quadro = requestAnimationFrame(() => document.getElementById(`${lista}-${foco}`)?.scrollIntoView({ block: 'nearest' }));
    return () => cancelAnimationFrame(quadro);
  }, [aberta, foco, lista]);

  const escolher = (o: Opcao | undefined) => {
    fechar();
    if (!o || o.valor === escolhida?.valor) return;
    setInterno(o.valor);
    aoMudar?.(o.valor);
  };
  const teclar = (e: KeyboardEvent) => {
    const mover = (para: number) => { e.preventDefault(); setFoco(Math.max(0, Math.min(opcoes.length - 1, para))); };
    if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const agora = Date.now();
      letras.current = { texto: (agora - letras.current.em < 700 ? letras.current.texto : '') + normalizar(e.key), em: agora };
      const achada = opcoes.findIndex((o) => normalizar(o.nome).startsWith(letras.current.texto));
      if (!aberta) abrir();
      if (achada >= 0) mover(achada);
      return;
    }
    if (!aberta) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir(); }
      return;
    }
    if (e.key === 'ArrowDown') mover(foco + 1);
    else if (e.key === 'ArrowUp') mover(foco - 1);
    else if (e.key === 'Home') mover(0);
    else if (e.key === 'End') mover(opcoes.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(opcoes[foco]); }
    else if (e.key === 'Tab') escolher(opcoes[foco]);
  };

  let n = -1;
  return (
    <div className="selecao">
      <button
        {...aria} ref={ancora} id={id} type="button" className="entrada" disabled={disabled} popoverTarget={lista}
        role="combobox" aria-haspopup="listbox" aria-expanded={aberta} aria-controls={lista} aria-activedescendant={aberta ? `${lista}-${foco}` : undefined}
        onKeyDown={teclar} onClick={() => setFoco(daEscolhida)}
      >
        <span>{escolhida?.nome}</span><ChevronDown size={16} aria-hidden />
      </button>
      {name && <input type="hidden" name={name} value={escolhida?.valor ?? ''} disabled={disabled} />}
      <div {...caixa} id={lista} className="flutuante opcoes" role="listbox" aria-label={aria['aria-label']}>
        {aberta && visiveis.map((g, i) => (
          <div key={g.rotulo ?? i} role="group" aria-label={g.rotulo}>
            {g.rotulo && <p aria-hidden>{g.rotulo}</p>}
            {g.opcoes.map((o) => {
              const k = ++n;
              return (
                <div
                  key={o.valor} id={`${lista}-${k}`} role="option" aria-selected={o === escolhida} data-foco={k === foco || undefined}
                  onPointerDown={(e) => e.preventDefault()} onPointerMove={() => setFoco(k)} onClick={() => escolher(o)}
                >
                  {o.icone && <Selo icone={o.icone} cor={o.cor!} tamanho={26} />}
                  <span>{o.nome}</span>
                  {o === escolhida && <Check size={16} aria-hidden />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
