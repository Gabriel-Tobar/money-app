'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ToggleEvent } from 'react';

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
  const abriuEm = useRef(0);

  const posicionar = useCallback(() => {
    if (!ancora.current) return;
    const r = (ancora.current.closest('.com-botao, .lancar-linhas > .campo') ?? ancora.current).getBoundingClientRect();
    // O teclado do celular cobre a parte de baixo da tela sem mudar a altura dela.
    const v = visualViewport;
    const fundo = v ? v.offsetTop + v.height : innerHeight;
    const w = Math.min(largura ?? Math.max(r.width, 200), innerWidth - 2 * FOLGA);
    const abaixo = fundo - r.bottom - 2 * FOLGA;
    const acima = r.top - 2 * FOLGA;
    const sobe = abaixo < Math.min(altura, 280) && acima > abaixo;
    setStyle({
      width: w, left: Math.max(FOLGA, Math.min(r.left, innerWidth - w - FOLGA)), maxHeight: Math.min(altura, sobe ? acima : abaixo),
      ...(sobe ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }),
    });
  }, [largura, altura]);
  const onBeforeToggle = (e: ToggleEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    setAberta(e.newState === 'open');
    if (e.newState !== 'open') return;
    abriuEm.current = Date.now();
    posicionar();
  };
  const fechar = () => { if (caixa.current?.matches(':popover-open')) caixa.current.hidePopover(); };
  const abrir = () => { if (!caixa.current?.matches(':popover-open')) caixa.current?.showPopover(); };

  // A caixa não acompanha a rolagem da tela: rolou por trás, fecha.
  // A exceção é logo depois de abrir, quando o teclado do celular ainda está saindo e a tela se ajeita sozinha.
  useEffect(() => {
    if (!aberta) return;
    const rolou = (e: Event) => {
      if (caixa.current?.contains(e.target as Node)) return;
      if (Date.now() - abriuEm.current < 600) posicionar();
      else fechar();
    };
    const teclado = () => requestAnimationFrame(posicionar);
    visualViewport?.addEventListener('resize', teclado);
    addEventListener('scroll', rolou, { capture: true, passive: true });
    // Só a largura conta: no celular, o teclado que some também muda a altura.
    const antes = innerWidth;
    const mudou = () => { if (innerWidth !== antes) fechar(); };
    addEventListener('resize', mudou);
    return () => { removeEventListener('scroll', rolou, { capture: true }); removeEventListener('resize', mudou); visualViewport?.removeEventListener('resize', teclado); };
  }, [aberta, posicionar]);

  return { ancora, aberta, abrir, fechar, caixa: { ref: caixa, popover: 'auto' as const, onBeforeToggle, style } };
}
