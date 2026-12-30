import type { ReactNode } from 'react';
import { Brilho } from '@/componentes/brilho';
import './acesso.css';

export default function Acesso({ children }: { children: ReactNode }) {
  return (
    <main className="acesso">
      <Brilho />
      <div className="acesso-caixa">
        <span className="marca"><span className="simbolo" />Money</span>
        {children}
      </div>
    </main>
  );
}
