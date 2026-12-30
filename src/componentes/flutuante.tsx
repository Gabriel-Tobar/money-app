'use client';

import { useEffect, useRef, useState, type CSSProperties, type ToggleEvent } from 'react';

const FOLGA = 8;

/**
 * Caixa que abre colada a um campo. Usa a API de popover do navegador: fica acima de tudo, inclusive de janelas,
 * e fecha com Esc ou clique fora. `largura` fixa a caixa; sem ela, acompanha o campo.
 */
export function useFlutuante({ largura, altura }: { largura?: number; altura: number }) {
  const ancora = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [aberta, setAberta] = useState(false);
  const [style, setStyle] = useState<CSSProperties>({});

  const onBeforeToggle = (e: ToggleEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    setAberta(e.newState === 'open');
    if (e.newState !== 'open') return;
    const r = (ancora.current!.closest('.com-botao') ?? ancora.current!).getBoundingClientRect();
    const w = Math.min(largura ?? Math.max(r.width, 200), innerWidth - 2 * FOLGA);
    const abaixo = innerHeight - r.bottom - 2 * FOLGA;
    const acima = r.top - 2 * FOLGA;
    const sobe = abaixo < Math.min(altura, 280) && acima > abaixo;
    setStyle({
      width: w, left: Math.max(FOLGA, Math.min(r.left, innerWidth - w - FOLGA)), maxHeight: Math.min(altura, sobe ? acima : abaixo),
      ...(sobe ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    });
  };
  const fechar = () => { if (caixa.current?.matches(':popover-open')) caixa.current.hidePopover(); };
  const abrir = () => { if (!caixa.current?.matches(':popover-open')) caixa.current?.showPopover(); };

  // A caixa não acompanha a rolagem da tela: rolou por trás, fecha.
  useEffect(() => {
    if (!aberta) return;
    const rolou = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) fechar(); };
    addEventListener('scroll', rolou, { capture: true, passive: true });
    // Só a largura conta: no celular, o teclado que some também muda a altura.
    const antes = innerWidth;
    const mudou = () => { if (innerWidth !== antes) fechar(); };
    addEventListener('resize', mudou);
    return () => { removeEventListener('scroll', rolou, { capture: true }); removeEventListener('resize', mudou); };
  }, [aberta]);

  return { ancora, aberta, abrir, fechar, caixa: { ref: caixa, popover: 'auto' as const, onBeforeToggle, style } };
}
