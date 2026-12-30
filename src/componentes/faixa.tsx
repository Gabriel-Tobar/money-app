'use client';

import { useEffect, useRef } from 'react';

const ENTRE_LINHAS = 7;
const PASSO = 5;
const suave = (n: number) => { const x = Math.max(0, Math.min(1, n)); return x * x * (3 - 2 * x); };

/**
 * Banner do Início: a palavra Money gravada em linhas que ondulam, como o fundo de uma cédula.
 * As linhas sobem onde há letra, e é esse relevo que escreve a palavra. O mouse empurra as linhas por perto.
 */
export function Faixa({ saudacao, data }: { saudacao: string; data: string }) {
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = tela.current!;
    const caixa = cv.parentElement!;
    const ctx = cv.getContext('2d')!;
    const letras = document.createElement('canvas');
    const tinta = document.createElement('canvas');
    const t = tinta.getContext('2d')!;
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: 0, y: 0, forca: 0, alvo: 0 };
    let [L, A, larguraDoRelevo, inicio, quadro] = [0, 0, 1, 0, 0];
    // Onde a palavra fica. Só ali as linhas grossas são desenhadas, que são a parte cara do quadro.
    let [de, larg] = [0, 1];
    let relevo: Uint8ClampedArray = new Uint8ClampedArray(4);

    const medir = () => {
      const dpr = Math.min(2, devicePixelRatio);
      [L, A] = [caixa.clientWidth, caixa.clientHeight];
      if (!L || !A) return;
      [cv.width, cv.height] = [Math.round(L * dpr), Math.round(A * dpr)];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const estreita = L < 640;
      const corpo = estreita ? Math.min(A * 0.62, L * 0.31) : Math.min(A * 0.98, L * 0.2);
      const l = letras.getContext('2d')!;
      const fonte = `800 ${corpo}px ${getComputedStyle(caixa).fontFamily}`;
      l.font = fonte;
      const largura = l.measureText('Money').width;
      const altura = corpo * 0.92;
      const x = estreita ? 16 : L - largura - 34;
      // Múltiplos de 4 caem em pixels inteiros também nas telas de 125%, 150% e 175%.
      de = Math.floor(x / 4) * 4 - 4;
      larg = Math.ceil((largura + 12) / 4) * 4;
      for (const c of [letras, tinta]) {
        [c.width, c.height] = [Math.round(larg * dpr), Math.round(A * dpr)];
        c.getContext('2d')!.setTransform(dpr, 0, 0, dpr, -de * dpr, 0);
      }
      // Mudar o tamanho do canvas apaga a fonte escolhida.
      l.font = fonte;
      l.fillStyle = '#fff';
      l.fillText('Money', x, (estreita ? 16 : (A - altura) / 2) + corpo * 0.71);

      // Cópia pequena e desfocada: diz quanto cada linha sobe em cada ponto.
      const mapa = document.createElement('canvas');
      [mapa.width, mapa.height] = [Math.max(1, Math.ceil(L / 3)), Math.max(1, Math.ceil(A / 3))];
      const m = mapa.getContext('2d', { willReadFrequently: true })!;
      m.filter = 'blur(1.6px)';
      m.drawImage(letras, de / 3, 0, larg / 3, A / 3);
      relevo = m.getImageData(0, 0, mapa.width, mapa.height).data;
      larguraDoRelevo = mapa.width;
    };

    const desenhar = (agora: number) => {
      // Sem tamanho quando a tela está sendo trocada: não há o que desenhar.
      if (!L || !A) return;
      const s = parado ? 9 : (agora - inicio) / 1000;
      mouse.forca += (mouse.alvo - mouse.forca) * 0.08;
      const linhas = new Path2D();
      const grossas = new Path2D();
      for (let base = -16; base < A + 22; base += ENTRE_LINHAS) {
        let dentro = false;
        for (let x = 0; x <= L + PASSO; x += PASSO) {
          let y = base + Math.sin(x * 0.0065 + s * 0.55 + base * 0.021) * 8 + Math.sin(x * 0.017 - s * 0.4 + base * 0.043) * 3.5;
          const i = (Math.min(larguraDoRelevo - 1, (x / 3) | 0) + ((y / 3) | 0) * larguraDoRelevo) * 4 + 3;
          y -= ((relevo[i] ?? 0) / 255) * 9 * suave((s * L * 0.8 - x) / 260);
          if (mouse.forca > 0.01) {
            const [dx, dy] = [x - mouse.x, y - mouse.y];
            y += dy * 0.75 * mouse.forca * Math.exp(-(dx * dx + dy * dy) / 5600);
          }
          if (x) linhas.lineTo(x, y);
          else linhas.moveTo(x, y);
          if (x < de - PASSO || x > de + larg + PASSO) continue;
          if (dentro) grossas.lineTo(x, y);
          else grossas.moveTo(x, y);
          dentro = true;
        }
      }

      ctx.clearRect(0, 0, L, A);
      ctx.strokeStyle = 'rgb(150 226 202 / .34)';
      ctx.lineWidth = 1;
      ctx.stroke(linhas);

      // As mesmas linhas, grossas e claras, só dentro das letras. Um reflexo passa por elas de tempos em tempos.
      const luz = ((s * 0.16) % 1.5) * L * 1.2 - L * 0.1;
      const cor = t.createLinearGradient(luz - 170, 0, luz + 170, 60);
      cor.addColorStop(0, '#bdf0df');
      cor.addColorStop(0.5, '#ffffff');
      cor.addColorStop(1, '#bdf0df');
      t.globalCompositeOperation = 'source-over';
      t.clearRect(de, 0, larg, A);
      t.strokeStyle = cor;
      t.lineWidth = 3.4;
      t.stroke(grossas);
      t.globalCompositeOperation = 'destination-in';
      t.drawImage(letras, de, 0, larg, A);
      ctx.globalAlpha = 0.13 * suave(s / 1.4);
      ctx.drawImage(letras, de, 0, larg, A);
      ctx.globalAlpha = suave(s / 1.1);
      ctx.drawImage(tinta, de, 0, larg, A);
      ctx.globalAlpha = 1;
    };

    // Só trabalha enquanto o banner está à vista.
    // Depois da entrada e sem o mouse por perto, metade dos quadros basta e o computador trabalha menos.
    let pular = true;
    const rodar = (agora: number) => {
      pular = !pular && agora - inicio > 2500 && mouse.alvo === 0 && mouse.forca < 0.01;
      if (!pular) desenhar(agora);
      quadro = parado ? 0 : requestAnimationFrame(rodar);
    };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; };
    const olho = new IntersectionObserver(([e]) => { if (!e.isIntersecting) parar(); else if (!quadro) quadro = requestAnimationFrame(rodar); });
    const regua = new ResizeObserver(() => { if (caixa.clientWidth !== L || caixa.clientHeight !== A) { medir(); if (parado) requestAnimationFrame(desenhar); } });
    const mover = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.alvo = 1; };
    const sair = () => { mouse.alvo = 0; };

    let vivo = true;
    const fonte = getComputedStyle(caixa).fontFamily;
    document.fonts.load(`800 40px ${fonte}`, 'Money').catch(() => {}).then(() => {
      if (!vivo) return;
      medir();
      // Conta desde já, e não do primeiro quadro: se ele demorar, a palavra já aparece inteira.
      inicio = performance.now();
      olho.observe(caixa);
      regua.observe(caixa);
    });
    caixa.addEventListener('pointermove', mover);
    caixa.addEventListener('pointerleave', sair);
    return () => {
      vivo = false;
      parar();
      olho.disconnect();
      regua.disconnect();
      caixa.removeEventListener('pointermove', mover);
      caixa.removeEventListener('pointerleave', sair);
    };
  }, []);

  return (
    <section className="faixa" aria-label="Money">
      <canvas ref={tela} aria-hidden />
      <p><strong>{saudacao}</strong>{data}</p>
    </section>
  );
}
