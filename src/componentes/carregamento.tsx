'use client';

import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { chegar, entre, espera, fimDasFrases, lancamentos, moedaParada, partir, passar, PRIMEIRA_FRASE, PRIMEIRO_LANCE, RITMO, voar } from '@/lib/cena';
import type { Chave } from '@/lib/idioma';
import type { Motion } from '@/lib/motion';
import { acharMarca, porSimbolo, semMovimento, tocar } from './palco';
import { useTextos } from './textos';

/** As frases da entrada, uma por lançamento da moeda. A segunda linha sai em verde. */
const FRASES: Chave[] = ['Cada gasto\nno lugar.', 'Cada conta\nem dia.', 'Cada meta\nmais perto.'];
/** Aparece no lugar delas se o painel ainda não estiver pronto. */
const DEMORANDO: Chave = 'Abrindo o seu Money';

const Contexto = createContext<(completa?: boolean) => void>(() => {});
/**
 * Chame ao entrar no sistema: a tela fica por cima até o painel estar pronto.
 * A cena completa, com as frases, é a recepção de quem acabou de criar a conta. No dia a dia a moeda só passa.
 */
export const useCarregamento = () => useContext(Contexto);

type Tela = { completa: boolean; chegou: boolean; aoTerminar: () => void };

export function CarregamentoProvider({ motion, children }: { motion: Motion | null; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [completa, setCompleta] = useState(false);
  // Arquivo com defeito não pode deixar a tela vazia: volta para a moeda.
  const [falhou, setFalhou] = useState(false);
  const iniciar = useCallback((inteira = false) => { setCompleta(inteira); setAberto(true); }, []);
  const falha = useCallback(() => setFalhou(true), []);
  const tela: Tela = { completa, chegou: usePathname() === '/inicio', aoTerminar: useCallback(() => setAberto(false), []) };

  return (
    <Contexto value={iniciar}>
      {children}
      {aberto && (motion && !falhou ? <Arquivo motion={motion} aoFalhar={falha} {...tela} /> : <Entrada {...tela} />)}
    </Contexto>
  );
}

/* ───────── A moeda e as frases ───────── */

/** Na versão curta, em segundos: quanto a moeda fica no meio da tela, e quando avisa que está demorando. */
const CURTA = 0.5;
const DEMOROU = 1.6;

function Entrada({ completa, chegou, aoTerminar }: Tela) {
  const { t: traduzir } = useTextos();
  const raiz = useRef<HTMLDivElement>(null);
  const pronto = useRef(chegou);
  useEffect(() => { pronto.current = chegou; }, [chegou]);

  useEffect(() => {
    const caixa = raiz.current!;
    const [fundo, simbolo] = ['.cortina', '.simbolo'].map((s) => caixa.querySelector<HTMLElement>(s)!);
    const frases = [...caixa.querySelectorAll<HTMLElement>('.frase')].map((el) => ({ el, palavras: [...el.querySelectorAll<HTMLElement>('i')] }));
    const parado = semMovimento();
    const cena = completa ? lancamentos : espera;
    const fim = !completa ? (parado ? 0.3 : CURTA) : parado ? 1.1 : fimDasFrases(FRASES.length);
    const demorou = !completa ? DEMOROU : parado ? 0 : PRIMEIRO_LANCE + RITMO * (FRASES.length - 1) + 0.14;
    let palco = { x: 0, chao: 0, raio: 0 };
    let marca: ReturnType<typeof acharMarca> = null;
    let [saiuEm, pulou, relogio] = [0, false, 0];

    const terminar = () => {
      if (marca) marca.simbolo.style.visibility = '';
      aoTerminar();
    };
    const medir = () => {
      const [L, A] = [caixa.clientWidth, caixa.clientHeight];
      const raio = Math.max(52, Math.min(112, Math.min(L, A) * 0.145));
      palco = { x: L / 2, chao: A * 0.4 + raio * 0.7, raio };
      caixa.style.setProperty('--chao', `${palco.chao}px`);
    };
    /** Cada palavra sobe e entra em foco. A frase inteira sai de uma vez, e mais rápido do que entrou. */
    const falar = (t: number) => frases.forEach(({ el, palavras }, i) => {
      const ultima = i === frases.length - 1;
      const de = ultima ? demorou : parado ? 99 : i ? PRIMEIRO_LANCE + RITMO * (i - 1) + 0.14 : PRIMEIRA_FRASE;
      const ate = i < FRASES.length - 1 ? PRIMEIRO_LANCE + RITMO * i - 0.04 : ultima ? 1e9 : fim + 0.02;
      const some = partir(entre(t, Math.min(ate, saiuEm || 1e9), Math.min(ate, saiuEm || 1e9) + 0.2));
      // A frase da demora só entra se a espera passar mesmo do fim.
      const visivel = t >= de && some < 1 && !(ultima && saiuEm && saiuEm <= de);
      el.style.visibility = visivel ? 'visible' : 'hidden';
      if (!visivel) return;
      el.style.opacity = String(1 - some);
      el.style.transform = `translateY(${-0.4 * some}em)`;
      el.style.filter = some ? `blur(${some * 8}px)` : '';
      palavras.forEach((p, k) => {
        const inicio = de + k * 0.06;
        const e = parado ? 1 : chegar(entre(t, inicio, inicio + 0.62));
        p.style.opacity = String(parado ? 1 : entre(t, inicio, inicio + 0.26));
        p.style.transform = `translateY(${(1 - e) * 0.55}em)`;
        p.style.filter = e < 0.995 ? `blur(${(1 - e) * 12}px)` : '';
      });
    });
    const quadro = (t: number) => {
      relogio = t;
      // Pular vale assim que o painel estiver pronto. Se ele não vier, depois de 8 segundos dá para sair mesmo assim.
      if (!saiuEm && ((pronto.current && (t >= fim || pulou)) || (pulou && t > 8))) {
        saiuEm = t;
        caixa.style.pointerEvents = 'none';
        marca = parado || !pronto.current ? null : acharMarca();
        if (marca) marca.simbolo.style.visibility = 'hidden';
      }
      falar(t);
      const s = saiuEm ? (t - saiuEm) * (completa ? 1 : 1.25) : 0;
      const e = passar(entre(s, 0.04, 0.68));
      if (saiuEm) fundo.style.opacity = String(1 - entre(s, 0.26, 0.66));
      let pose = parado ? { ...lancamentos(PRIMEIRO_LANCE - 0.01, palco), alfa: entre(t, 0, 0.3) * (1 - entre(s, 0, 0.3)), ondas: [] } : cena(saiuEm || t, palco);
      if (marca) {
        pose = voar(pose, marca.alvo, e, 1);
        porSimbolo(simbolo, pose.x, pose.y, pose.raio * 2, moedaParada(e));
      } else if (saiuEm) pose = { ...pose, alfa: 1 - e };
      if (s >= 0.7) terminar();
      return pose;
    };

    // Sem a moeda, a tela limpa segura até o painel chegar.
    const chamada = Date.now();
    let esperando: ReturnType<typeof setTimeout>;
    const semMoeda = () => {
      if (pronto.current || Date.now() - chamada > 8000) aoTerminar();
      else esperando = setTimeout(semMoeda, 60);
    };
    const parar = tocar(caixa, { medir, quadro, aoFalhar: semMoeda }, completa ? undefined : 900);
    const pular = () => { if (relogio > 0.3) pulou = true; };
    addEventListener('keydown', pular);
    caixa.addEventListener('pointerdown', pular);
    return () => {
      parar();
      clearTimeout(esperando);
      removeEventListener('keydown', pular);
      caixa.removeEventListener('pointerdown', pular);
      if (marca) marca.simbolo.style.visibility = '';
    };
  }, [aoTerminar, completa]);

  return (
    <div className="palco entrada-no-sistema" ref={raiz} role="status">
      <div className="cortina" />
      <p className="so-leitor">{traduzir(DEMORANDO)}</p>
      {[...(completa ? FRASES : []), DEMORANDO].map((chave) => (
        <p key={chave} className="frase" aria-hidden>
          {traduzir(chave).split('\n').map((linha) => <span key={linha}>{linha.split(' ').map((palavra, i) => <i key={i}>{palavra}</i>)}</span>)}
        </p>
      ))}
      <span className="simbolo" />
    </div>
  );
}

/* ───────── Um arquivo de motion em public/motion toma o lugar da moeda ───────── */

/** Tempo mínimo da tela com arquivo, em milissegundos. Ajuste para a duração do seu motion. */
const DURACAO_MINIMA = 2600;
const SAIDA = 450;

function Arquivo({ motion, chegou, aoTerminar, aoFalhar }: Tela & { motion: Motion; aoFalhar: () => void }) {
  const { t } = useTextos();
  const [inicio] = useState(() => Date.now());
  const [saindo, setSaindo] = useState(false);
  useEffect(() => {
    if (!chegou) return;
    const espera = saindo ? setTimeout(aoTerminar, SAIDA) : setTimeout(() => setSaindo(true), Math.max(0, DURACAO_MINIMA - (Date.now() - inicio)));
    return () => clearTimeout(espera);
  }, [chegou, saindo, inicio, aoTerminar]);

  return (
    <div className="carregamento" role="status" data-saindo={saindo || undefined}>
      <div className="carregamento-motion">
        {motion.tipo === 'video' ? <video src={motion.url} autoPlay loop muted playsInline onError={aoFalhar} />
          : motion.tipo === 'imagem' ? <img src={motion.url} alt="" onError={aoFalhar} />
            : <Lottie url={motion.url} aoFalhar={aoFalhar} />}
      </div>
      <p>{t(DEMORANDO)}</p>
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
