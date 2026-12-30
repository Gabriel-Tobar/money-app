import type { ReactNode } from 'react';
import './artigo.css';

export default function Documentos({ children }: { children: ReactNode }) {
  return <div className="artigo">{children}</div>;
}
