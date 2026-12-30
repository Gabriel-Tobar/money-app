'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Motion } from '@/lib/motion';
import { useTextos } from './textos';

/** Tempo mínimo da tela, em milissegundos. Ajuste para a duração do seu motion. */
const DURACAO_MINIMA = 2600;
const SAIDA = 450;

const Contexto = createContext<() => void>(() => {});
/** Chame ao entrar no sistema: a tela fica por cima até o painel estar pronto. */
export const useCarregamento = () => useContext(Contexto);

type Fase = 'fora' | 'rodando' | 'saindo';

export function CarregamentoProvider({ motion, children }: { motion: Motion | null; children: ReactNode }) {
  const { t } = useTextos();
  const [fase, setFase] = useState<Fase>('fora');
  const inicio = useRef(0);
  const caminho = usePathname();
  const chegou = caminho === '/inicio';

  const iniciar = useCallback(() => {
    inicio.current = Date.now();
    setFase('rodando');
  }, []);

  useEffect(() => {
    if (fase === 'rodando' && chegou) {
      const t = setTimeout(() => setFase('saindo'), Math.max(0, DURACAO_MINIMA - (Date.now() - inicio.current)));
      return () => clearTimeout(t);
    }
    if (fase === 'saindo') {
      const t = setTimeout(() => setFase('fora'), SAIDA);
      return () => clearTimeout(t);
    }
  }, [fase, chegou]);

  return (
    <Contexto value={iniciar}>
      {children}
      {fase !== 'fora' && (
        <div className="carregamento" role="status" data-saindo={fase === 'saindo' || undefined}>
          <div className="carregamento-motion">
            <MotionDoCarregamento motion={motion} />
          </div>
          <p>{t('Abrindo o seu Money')}</p>
        </div>
      )}
    </Contexto>
  );
}

function MotionDoCarregamento({ motion }: { motion: Motion | null }) {
  // Arquivo com defeito não pode deixar a tela vazia: volta para a roseta.
  const [falhou, setFalhou] = useState(false);
  const falha = useCallback(() => setFalhou(true), []);
  if (motion && !falhou) {
    if (motion.tipo === 'video') return <video src={motion.url} autoPlay loop muted playsInline onError={falha} />;
    if (motion.tipo === 'imagem') return <img src={motion.url} alt="" onError={falha} />;
    return <Lottie url={motion.url} aoFalhar={falha} />;
  }
  return (
    <div className="roseta" aria-hidden>
      <i />
      <i />
    </div>
  );
}

function Lottie({ url, aoFalhar }: { url: string; aoFalhar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let animacao: { destroy: () => void } | null = null;
    let cancelado = false;
    // O JSON é lido aqui porque o player não avisa quando o arquivo vem com defeito.
    Promise.all([import('lottie-web/build/player/lottie_light'), fetch(url).then((r) => r.json())])
      .then(([{ default: lottie }, dados]) => {
        if (cancelado || !caixa.current) return;
        if (!Array.isArray(dados?.layers)) throw new Error('O arquivo do motion não é um Lottie.');
        // Imagens exportadas junto com o JSON ficam em public/motion/images.
        animacao = lottie.loadAnimation({ container: caixa.current, animationData: dados, assetsPath: '/motion/images/', loop: true, autoplay: true, renderer: 'svg' });
      })
      .catch(() => {
        if (!cancelado) aoFalhar();
      });
    return () => {
      cancelado = true;
      animacao?.destroy();
    };
  }, [url, aoFalhar]);
  return <div className="lottie" ref={caixa} />;
}
