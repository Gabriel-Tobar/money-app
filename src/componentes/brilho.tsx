'use client';

import { useEffect, useRef } from 'react';

// Um verde só, em três tamanhos. A mancha menor vai na frente e as outras formam o rastro.
const MANCHAS = [
  { classe: 'longe', passo: 0.035, x: -90, y: 60 },
  { classe: 'meio', passo: 0.065, x: 70, y: -40 },
  { classe: 'perto', passo: 0.12, x: 0, y: 0 },
];

/** Fundo do login: luz desfocada que segue o mouse e revela o gravado de cédula por baixo. */
export function Brilho() {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = raiz.current!;
    const manchas = [...el.querySelectorAll<HTMLElement>('.mancha')];
    const lente = el.querySelector<HTMLElement>('.lente')!;
    const gravado = lente.firstElementChild as HTMLElement;
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const alvo = { x: innerWidth / 2, y: innerHeight / 2 };
    const pos = [...MANCHAS, null].map(() => ({ ...alvo }));
    let mexeu = 0;
    let quadro = 0;

    const mover = (e: PointerEvent) => {
      alvo.x = e.clientX;
      alvo.y = e.clientY;
      mexeu = performance.now();
    };
    const desenhar = (agora: number) => {
      // Sem mouse por perto (celular, por exemplo), a luz passeia sozinha.
      if (!parado && agora - mexeu > 4000) {
        alvo.x = innerWidth * (0.5 + 0.3 * Math.sin(agora / 4200));
        alvo.y = innerHeight * (0.5 + 0.28 * Math.cos(agora / 5300));
      }
      pos.forEach((p, i) => {
        const passo = parado ? 1 : (MANCHAS[i]?.passo ?? 0.16);
        p.x += (alvo.x - p.x) * passo;
        p.y += (alvo.y - p.y) * passo;
      });
      manchas.forEach((m, i) => { m.style.transform = `translate3d(${pos[i].x + MANCHAS[i].x}px, ${pos[i].y + MANCHAS[i].y}px, 0)`; });
      const l = pos[MANCHAS.length];
      lente.style.transform = `translate3d(${l.x}px, ${l.y}px, 0)`;
      gravado.style.transform = `translate3d(${-l.x}px, ${-l.y}px, 0)`;
      quadro = requestAnimationFrame(desenhar);
    };

    addEventListener('pointermove', mover, { passive: true });
    quadro = requestAnimationFrame(desenhar);
    return () => {
      removeEventListener('pointermove', mover);
      cancelAnimationFrame(quadro);
    };
  }, []);

  return (
    <div className="brilho" ref={raiz} aria-hidden>
      {MANCHAS.map((m) => <div key={m.classe} className={`mancha ${m.classe}`} />)}
      <div className="lente"><div className="gravado" /></div>
    </div>
  );
}
