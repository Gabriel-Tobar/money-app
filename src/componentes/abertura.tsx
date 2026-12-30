'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { JA_VIU } from '@/lib/abertura';
import { abertura, CHEGA, DECOLA, entre, letra, misturar, passar, ROLOU, simboloPlano, voar } from '@/lib/cena';
import { SIMBOLO_NA_MOEDA } from '@/lib/moeda';
import { acharMarca, caixaDoTexto, porSimbolo, semMovimento, tocar } from './palco';

/** A bolinha vira moeda, a moeda rola e deixa "Money" escrito, e o logo voa para o lugar dele na página. */
export function Abertura() {
  const [acabou, setAcabou] = useState(false);
  const terminar = useCallback(() => setAcabou(true), []);
  // A cena sai da página quando acaba, e com ela a placa de vídeo é liberada.
  return acabou ? null : <Cena aoTerminar={terminar} />;
}

function Cena({ aoTerminar }: { aoTerminar: () => void }) {
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const caixa = raiz.current!;
    if (!html.hasAttribute('data-abertura')) return aoTerminar();
    try { sessionStorage.setItem(JA_VIU, '1'); } catch { /* sem armazenamento: mostra de novo na próxima vez */ }

    const [fundo, palavra, simbolo] = ['.cortina', '.abertura-palavra', '.simbolo'].map((s) => caixa.querySelector<HTMLElement>(s)!);
    const letras = [...palavra.children] as HTMLElement[];
    const parado = semMovimento();
    // A partir daqui a cena sabe terminar sozinha: desliga a rede de segurança do CSS.
    caixa.style.animation = 'none';
    let palco = { x: 0, chao: 0, raio: 0 };
    let final = { x: 0, raio: 0 };
    let corpo = 0;
    let centros: number[] = [];
    let lugar = { x: 0, y: 0 };
    let origem = new DOMRect();
    let marca: ReturnType<typeof acharMarca> = null;
    let pulouEm = 0;

    const terminar = () => {
      if (marca) marca.el.style.visibility = '';
      html.removeAttribute('data-abertura');
      aoTerminar();
    };
    const medir = () => {
      const [L, A] = [caixa.clientWidth, caixa.clientHeight];
      const raio = Math.max(66, Math.min(132, Math.min(L, A) * 0.17));
      corpo = raio * 0.96;
      palavra.style.fontSize = `${corpo}px`;
      palavra.style.transform = '';
      for (const l of letras) l.style.transform = '';
      const menor = corpo * 0.58;
      const vao = corpo * 0.24;
      const esquerda = (L - menor * 2 - vao - palavra.offsetWidth) / 2;
      final = { x: esquerda + menor, raio: menor };
      palco = { x: L / 2, chao: A / 2 + menor, raio };
      lugar = { x: esquerda + menor * 2 + vao, y: A / 2 - palavra.offsetHeight / 2 };
      centros = letras.map((l) => lugar.x + l.offsetLeft + l.offsetWidth / 2);
      const m = caixaDoTexto(letras[0]);
      origem = new DOMRect(m.x + lugar.x, m.y + lugar.y, m.width, m.height);
    };
    const quadro = (agora: number) => {
      // Quem prefere menos movimento vê o logo pronto, que só aparece e some.
      const t = parado ? ROLOU + 0.4 : agora;
      const saida = pulouEm ? entre(agora, pulouEm, pulouEm + 0.26) : parado ? entre(agora, 1.1, 1.4) : 0;
      if (parado || pulouEm) caixa.style.opacity = String((parado ? entre(agora, 0, 0.3) : 1) * (1 - saida));
      if (saida === 1) terminar();

      let pose = abertura(t, palco, final);
      letras.forEach((l, i) => {
        const e = letra(t, i);
        l.style.visibility = e > 0 ? 'visible' : 'hidden';
        l.style.transform = `translateX(${(pose.x - centros[i]) * (1 - e)}px) scale(${misturar(0.62, 1, e)})`;
      });

      const e = passar(entre(t, DECOLA, CHEGA));
      if (e > 0 && !marca && !pulouEm) {
        marca = acharMarca();
        if (marca) marca.el.style.visibility = 'hidden';
        caixa.style.pointerEvents = 'none';
      }
      if (e > 0 && !marca) caixa.style.opacity = String(1 - e);
      let [x, y, escala] = [lugar.x, lugar.y, 1];
      if (marca) {
        pose = voar(pose, marca.alvo, e, 0);
        escala = misturar(1, marca.corpo / corpo, e);
        // Compara as mesmas caixas de texto dos dois lados, para as letras caírem exatamente em cima.
        x = misturar(lugar.x, marca.palavra.x - (origem.x - lugar.x) * escala, e);
        y = misturar(lugar.y, marca.palavra.y - (origem.y - lugar.y) * escala, e);
        porSimbolo(simbolo, pose.x, pose.y, pose.raio * 2 * SIMBOLO_NA_MOEDA, simboloPlano(e));
      }
      palavra.style.transform = `translate(${x}px, ${y}px) scale(${escala})`;
      fundo.style.opacity = String(1 - entre(t, DECOLA + 0.28, CHEGA - 0.02));
      if (t >= CHEGA) terminar();
      return pose;
    };

    let relogio = 0;
    const parar = tocar(caixa, { medir, quadro: (t) => { relogio = t; return quadro(t); }, aoFalhar: terminar });
    const pular = () => { if (!pulouEm && relogio < DECOLA) pulouEm = relogio || 0.001; };
    addEventListener('keydown', pular);
    caixa.addEventListener('pointerdown', pular);
    return () => {
      parar();
      removeEventListener('keydown', pular);
      caixa.removeEventListener('pointerdown', pular);
      if (marca) marca.el.style.visibility = '';
    };
  }, [aoTerminar]);

  return (
    <div className="palco abertura" ref={raiz} aria-hidden>
      <div className="cortina" />
      <div className="abertura-palavra">{[...'Money'].map((l, i) => <span key={i}>{l}</span>)}</div>
      <span className="simbolo" />
    </div>
  );
}
