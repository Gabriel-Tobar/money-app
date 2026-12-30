'use client';

import { useLinkStatus } from 'next/link';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { espera } from '@/lib/cena';
import { POSE } from '@/lib/moeda';
import { semMovimento, tocar } from './palco';
import { useTextos } from './textos';

/** Página que abre antes disso não mostra a moeda: piscar uma tela de espera deixa o sistema com cara de lento. */
const TOLERANCIA = 220;
const SAIDA = 200;

const Contexto = createContext<(quantas: 1 | -1) => void>(() => {});

/** Carregamento padrão do painel: a moeda salta no lugar do conteúdo enquanto a próxima página não chega. */
export function EsperaProvider({ children }: { children: ReactNode }) {
  const [paginas, setPaginas] = useState(0);
  const [avisar] = useState(() => (n: 1 | -1) => setPaginas((p) => p + n));
  const [fase, setFase] = useState<'fora' | 'rodando' | 'saindo'>('fora');
  const esperando = paginas > 0;

  useEffect(() => {
    const t = setTimeout(() => setFase((f) => (esperando ? 'rodando' : f === 'fora' ? f : 'saindo')), esperando ? TOLERANCIA : 0);
    const u = esperando ? 0 : setTimeout(() => setFase('fora'), SAIDA);
    return () => { clearTimeout(t); clearTimeout(u); };
  }, [esperando]);

  return (
    <Contexto value={avisar}>
      {children}
      {fase !== 'fora' && <Moeda saindo={fase === 'saindo'} />}
    </Contexto>
  );
}

/** Vai dentro de um Link: avisa o painel enquanto a página daquele link está a caminho. */
export function EsperaDoLink() {
  const { pending } = useLinkStatus();
  const avisar = useContext(Contexto);
  useEffect(() => {
    if (!pending) return;
    avisar(1);
    return () => avisar(-1);
  }, [pending, avisar]);
  return null;
}

function Moeda({ saindo }: { saindo: boolean }) {
  const { t } = useTextos();
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = caixa.current!;
    const parado = semMovimento();
    let palco = { x: 0, chao: 0, raio: 42 };
    return tocar(el, {
      medir: () => { palco = { ...palco, x: el.clientWidth / 2, chao: el.clientHeight / 2 + 42 }; },
      quadro: (s) => (parado ? { ...POSE, ...palco, y: palco.chao - palco.raio, sombra: 1 } : espera(s, palco)),
      aoFalhar: () => {},
    });
  }, []);
  return (
    <div className="espera" role="status" data-saindo={saindo || undefined}>
      <div className="palco-da-espera" ref={caixa} />
      <p className="so-leitor">{t('Carregando')}</p>
    </div>
  );
}
