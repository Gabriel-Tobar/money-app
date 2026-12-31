import { criarMoeda, type Moeda, type Pose } from '@/lib/moeda';

export const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Quanto de engasgo a cena absorve ao todo, em segundos. */
const FOLGA = 0.8;
/** Se a moeda não ficar pronta neste tempo, em milissegundos, a página abre sem ela. */
const PACIENCIA = 2500;

/**
 * Põe a moeda numa caixa e toca a cena. Um relógio só move a moeda, as letras e as frases, então nada perde o passo.
 * Se o computador engasgar enquanto a página abre, a cena espera em vez de pular um pedaço. Mas só até a folga acabar:
 * numa máquina lenta ela perde quadros e termina na hora certa, em vez de rodar em câmera lenta.
 */
export function tocar(caixa: HTMLElement, cena: { medir: () => void; quadro: (t: number) => Pose; aoFalhar: () => void }, paciencia = PACIENCIA) {
  let vivo = true;
  let moeda: Moeda | null = null;
  let [id, t, antes, folga] = [0, 0, 0, FOLGA];
  const tela = () => {
    const c = document.createElement('canvas');
    caixa.querySelector('canvas')?.remove();
    caixa.append(c);
    return c;
  };
  const medir = () => { moeda?.medir(); cena.medir(); };
  const regua = new ResizeObserver(medir);
  const rodar = (agora: number) => {
    const passou = antes ? (agora - antes) / 1000 : 0;
    const perdoado = Math.min(folga, Math.max(0, passou - 0.05));
    folga -= perdoado;
    t += passou - perdoado;
    antes = agora;
    id = requestAnimationFrame(rodar);
    moeda!.desenhar(cena.quadro(t));
  };
  const desistir = () => {
    if (!vivo) return;
    vivo = false;
    cena.aoFalhar();
  };
  const chamada = performance.now();
  const limite = setTimeout(desistir, paciencia);
  criarMoeda(tela).then((m) => {
    clearTimeout(limite);
    // Com a placa de vídeo ocupada a página inteira pode ter parado, e o limite não teve como avisar.
    if (performance.now() - chamada > paciencia) desistir();
    if (!vivo) return m.destruir();
    moeda = m;
    regua.observe(caixa);
    cena.medir();
    id = requestAnimationFrame(rodar);
  }).catch(desistir);

  return () => {
    vivo = false;
    clearTimeout(limite);
    cancelAnimationFrame(id);
    regua.disconnect();
    moeda?.destruir();
    caixa.querySelector('canvas')?.remove();
  };
}

/** O logo que está à vista na página: o do menu, o do topo no celular ou o da tela de acesso. */
export function acharMarca() {
  for (const el of document.querySelectorAll<HTMLElement>('.marca')) {
    const simbolo = el.querySelector<HTMLElement>('.simbolo');
    const texto = el.lastChild;
    if (!simbolo || !texto || !el.checkVisibility()) continue;
    // Girando, a moeda do logo teria outra medida.
    simbolo.style.animation = 'none';
    const s = simbolo.getBoundingClientRect();
    if (!s.width || s.bottom < 0 || s.top > innerHeight) continue;
    return { el, simbolo, alvo: { x: s.left + s.width / 2, y: s.top + s.height / 2, lado: s.width }, palavra: caixaDoTexto(texto), corpo: parseFloat(getComputedStyle(el).fontSize) };
  }
  return null;
}

export function caixaDoTexto(no: Node) {
  const r = document.createRange();
  r.selectNodeContents(no);
  return r.getBoundingClientRect();
}

export function porSimbolo(el: HTMLElement, x: number, y: number, lado: number, opacidade: number) {
  el.style.opacity = String(opacidade);
  el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  el.style.width = el.style.height = `${lado}px`;
}
