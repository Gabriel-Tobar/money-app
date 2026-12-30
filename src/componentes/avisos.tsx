'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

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
    setTimeout(() => tirar(id), opcoes.acao || opcoes.tipo === 'erro' ? 7000 : 3500);
  }, [tirar]);

  return (
    <Contexto value={avisar}>
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.id} className="aviso" data-tipo={a.tipo}>
            <span>{a.texto}</span>
            {a.acao && <button type="button" onClick={() => { a.acao!.fazer(); tirar(a.id); }}>{a.acao.rotulo}</button>}
          </div>
        ))}
      </div>
    </Contexto>
  );
}
