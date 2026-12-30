'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

type Opcoes = { tipo?: 'ok' | 'erro'; acao?: { rotulo: string; fazer: () => void } };
type Aviso = Opcoes & { id: number; texto: string };

const Contexto = createContext<(texto: string, opcoes?: Opcoes) => void>(() => {});
export const useAvisos = () => useContext(Contexto);

let proximo = 1;

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const tirar = useCallback((id: number) => setAvisos((l) => l.filter((a) => a.id !== id)), []);
  const avisar = useCallback((texto: string, opcoes: Opcoes = {}) => {
    const id = proximo++;
    setAvisos((l) => [...l.slice(-2), { id, texto, ...opcoes }]);
  }, []);

  return (
    <Contexto value={avisar}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => <UmAviso key={a.id} aviso={a} tirar={tirar} />)}
      </div>
    </Contexto>
  );
}

function UmAviso({ aviso: { id, texto, tipo, acao }, tirar }: { aviso: Aviso; tirar: (id: number) => void }) {
  // O tempo conta a partir de quando o aviso aparece.
  const duracao = acao || tipo === 'erro' ? 7000 : 3500;
  useEffect(() => {
    const espera = setTimeout(() => tirar(id), duracao);
    return () => clearTimeout(espera);
  }, [id, duracao, tirar]);
  return (
    <div className="aviso" data-tipo={tipo}>
      <span>{texto}</span>
      {acao && <button type="button" onClick={() => { acao.fazer(); tirar(id); }}>{acao.rotulo}</button>}
    </div>
  );
}
