'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

/** `andamento` fica na tela até ser trocado por outro aviso ou tirado. */
type Opcoes = { tipo?: 'ok' | 'erro' | 'andamento'; acao?: { rotulo: string; fazer: () => void } };
type Aviso = Opcoes & { id: number; texto: string };
type Avisos = {
  /** Mostra o aviso e devolve o número dele. Com `lugar`, troca o aviso daquele número. */
  avisar: (texto: string, opcoes?: Opcoes, lugar?: number) => number;
  tirar: (id: number) => void;
};

const Contexto = createContext<Avisos>({ avisar: () => 0, tirar: () => {} });
export const useAvisos = () => useContext(Contexto);

let proximo = 1;

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [{ avisar, tirar }] = useState<Avisos>(() => ({
    avisar(texto, opcoes, lugar) {
      const id = lugar ?? proximo++;
      const novo = { id, texto, ...opcoes };
      setAvisos((l) => (l.some((a) => a.id === id) ? l.map((a) => (a.id === id ? novo : a)) : [...l.slice(-2), novo]));
      return id;
    },
    tirar: (id) => setAvisos((l) => l.filter((a) => a.id !== id)),
  }));
  const caixa = useRef<HTMLDivElement>(null);
  const ultimo = avisos.at(-1);
  const novidade = ultimo && `${ultimo.id} ${ultimo.texto}`;
  // Uma janela aberta cobre a página inteira. Abrir a caixa de novo põe os avisos por cima dela.
  useEffect(() => {
    const el = caixa.current!;
    if (el.matches(':popover-open') && (!novidade || !document.querySelector('dialog[open]'))) return;
    if (el.matches(':popover-open')) el.hidePopover();
    el.showPopover();
  }, [novidade]);

  return (
    <Contexto value={{ avisar, tirar }}>
      {children}
      <div className="avisos" role="status" aria-live="polite" popover="manual" ref={caixa}>
        {avisos.map((a) => <UmAviso key={a.id} aviso={a} tirar={tirar} />)}
      </div>
    </Contexto>
  );
}

function UmAviso({ aviso: { id, texto, tipo, acao }, tirar }: { aviso: Aviso; tirar: (id: number) => void }) {
  // O tempo conta a partir de quando o aviso aparece.
  const duracao = acao || tipo === 'erro' ? 7000 : 3500;
  const emAndamento = tipo === 'andamento';
  useEffect(() => {
    if (emAndamento) return;
    const espera = setTimeout(() => tirar(id), duracao);
    return () => clearTimeout(espera);
  }, [id, texto, duracao, emAndamento, tirar]);
  return (
    <div className="aviso" data-tipo={tipo}>
      {emAndamento && <i className="moeda-girando" aria-hidden />}
      <span>{texto}</span>
      {acao && <button type="button" onClick={() => { acao.fazer(); tirar(id); }}>{acao.rotulo}</button>}
    </div>
  );
}
