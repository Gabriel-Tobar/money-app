import { POSE, type Onda, type Pose } from './moeda.ts';

// A coreografia da moeda. Cada função recebe o tempo, em segundos, e devolve a pose daquele instante.
// Nada aqui guarda estado: o mesmo tempo dá sempre a mesma imagem.

const VOLTA = Math.PI * 2;
export const misturar = (a: number, b: number, x: number) => a + (b - a) * x;
/** Quanto já andou entre dois instantes, de 0 a 1. */
export const entre = (t: number, de: number, ate: number) => Math.max(0, Math.min(1, (t - de) / (ate - de)));
/** Chega rápido e pousa devagar. */
export const chegar = (x: number) => 1 - (1 - x) ** 5;
/** Sai devagar e vai embora rápido. */
export const partir = (x: number) => x ** 3;
/** Vai de um repouso a outro. */
export const passar = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
const arco = (x: number) => 4 * x * (1 - x);

export type Palco = { x: number; chao: number; raio: number };

/* ───────── A bolinha cai, quica e abre em moeda ───────── */

const QUEDA = 0.42;
const TOQUE = 0.11;
const VOO = 0.82;
export const POUSO = QUEDA + TOQUE + VOO;
const bolaDe = (raio: number) => Math.max(9, raio * 0.17);

/** Depois de pousar, a moeda ainda balança um pouco. `v` é a velocidade com que ela chegou girando. */
const balanco = (t: number, v: number, ritmo = 11, freio = 7) => (v / ritmo) * Math.exp(-freio * t) * Math.sin(ritmo * t);
/** Giro que freia no fim: `fim` é a parte da velocidade que sobra na chegada. */
const giro = (u: number, fim: number) => u * (2 - fim) - u * u * (1 - fim);
const SOBRA = 0.42;

const roseta = (t: number, x: number, y: number, raio: number, forca = 0.5): Onda[] =>
  (t < 0 || t > 1.3 ? [] : [{ x, y, raio: misturar(raio * 0.9, raio * 2.15, chegar(t / 1.3)), achata: 1, alfa: forca * (1 - t / 1.3) ** 1.6 }]);
const noChao = (t: number, x: number, y: number, de: number, ate: number, forca = 0.5): Onda[] =>
  (t < 0 || t > 0.9 ? [] : [{ x, y, raio: misturar(de, ate, chegar(t / 0.9)), achata: 0.24, alfa: forca * (1 - t / 0.9) ** 1.4 }]);

export function bolinhaViraMoeda(t: number, { x, chao, raio }: Palco): Pose {
  const bola = bolaDe(raio);
  const ondas = [...noChao(t - QUEDA, x, chao, bola, raio * 2.3), ...roseta(t - POUSO, x, chao - raio, raio)];
  if (t < QUEDA) {
    const q = (Math.max(0, t) / QUEDA) ** 2;
    return { ...POSE, x, chao, raio: bola, forma: 0, y: misturar(-bola * 3, chao - bola * 1.3, q), estica: 1 + 0.3 * q, sombra: q ** 2, ondas };
  }
  if (t < QUEDA + TOQUE) {
    const u = (t - QUEDA) / TOQUE;
    const estica = u < 0.42 ? misturar(1.3, 0.56, u / 0.42) : misturar(0.56, 1.28, (u - 0.42) / 0.58);
    return { ...POSE, x, chao, raio: bola, forma: 0, y: chao - bola * estica, estica, sombra: 1, ondas };
  }
  if (t < POUSO) {
    const u = (t - QUEDA - TOQUE) / VOO;
    const estica = misturar(1.28, 1, entre(u, 0, 0.22));
    return {
      ...POSE, x, chao, ondas, estica, sombra: 1,
      raio: misturar(bola, raio, passar(entre(u, 0.04, 0.74))),
      forma: passar(entre(u, 0.14, 0.62)),
      y: misturar(chao - bola * estica, chao - raio, u) - raio * 1.25 * arco(u),
      giroX: VOLTA * 2 * giro(u, SOBRA),
      giroY: 0.32 * Math.sin(Math.PI * u),
    };
  }
  const d = t - POUSO;
  return {
    ...POSE, x, chao, raio, ondas, sombra: 1,
    y: chao - raio - raio * 0.06 * arco(entre(d, 0, 0.19)),
    giroX: VOLTA * 2 + balanco(d, (VOLTA * 2 * SOBRA) / VOO),
    giroY: balanco(d, (-0.32 * Math.PI) / VOO, 9, 5.5),
    luz: misturar(-1.6, 1.6, passar(entre(d, 0.16, 0.86))),
  };
}

/* ───────── Abertura: a moeda rola e deixa a palavra para trás ───────── */

export const ROLA = 2;
export const ROLOU = 2.78;
/** Quando o logo pronto sai do meio da tela e voa para o lugar dele. */
export const DECOLA = 3.3;
export const CHEGA = 3.95;

/** `final` é onde a moeda para, ao lado da palavra. Ela rola sem escorregar e termina com o símbolo de pé. */
export function abertura(t: number, palco: Palco, final: { x: number; raio: number }): Pose {
  if (t < ROLA) return bolinhaViraMoeda(t, palco);
  const e = passar(entre(t, ROLA, ROLOU));
  const quartos = Math.max(1, Math.round((palco.x - final.x) / ((palco.raio + final.raio) / 2) / (Math.PI / 2)));
  const raio = misturar(palco.raio, final.raio, e);
  return { ...bolinhaViraMoeda(t, palco), x: misturar(palco.x, final.x, e), raio, y: palco.chao - raio, giroZ: quartos * (Math.PI / 2) * e };
}

/** Cada letra sai de trás da moeda, uma logo depois da outra. */
export const letra = (t: number, i: number) => chegar(entre(t, ROLA + 0.08 + i * 0.035, ROLA + 0.84 + i * 0.035));

/* ───────── Entrada no sistema: uma frase a cada lançamento ───────── */

export const PRIMEIRA_FRASE = 0.8;
export const PRIMEIRO_LANCE = 1.8;
export const RITMO = 0.95;
const LANCE = 0.62;
/** Fim da última frase. Só depois disso a tela pode abrir. */
export const fimDasFrases = (quantas: number) => PRIMEIRO_LANCE + RITMO * (quantas - 1) - 0.03;

export function lancamentos(t: number, palco: Palco): Pose {
  const base = bolinhaViraMoeda(t, palco);
  if (t < PRIMEIRO_LANCE) return base;
  const n = Math.floor((t - PRIMEIRO_LANCE) / RITMO);
  const d = t - PRIMEIRO_LANCE - n * RITMO;
  const u = entre(d, 0, LANCE);
  const { x, chao, raio } = palco;
  // Uma volta e meia por lance: a moeda mostra o símbolo e o cifrão, um de cada vez.
  const meia = VOLTA * 1.5;
  return {
    ...base,
    y: chao - raio - raio * 0.72 * arco(u) - raio * 0.05 * arco(entre(d, LANCE, LANCE + 0.17)),
    giroX: VOLTA * 2 + meia * (n + giro(u, SOBRA)) + (d > LANCE ? balanco(d - LANCE, (meia * SOBRA) / LANCE) : 0),
    giroY: 0.3 * Math.sin(Math.PI * u),
    luz: 9,
    ondas: [...roseta(d - LANCE, x, chao - raio, raio, 0.4), ...(n ? roseta(d - LANCE + RITMO, x, chao - raio, raio, 0.4) : roseta(t - POUSO, x, chao - raio, raio))],
  };
}

/* ───────── Espera padrão: saltos em pião, sem emenda ───────── */

const CICLO = 1.15;

export function espera(t: number, { x, chao, raio }: Palco): Pose {
  const n = Math.floor(t / CICLO);
  const u = entre((t % CICLO) / CICLO, 0, 0.78);
  const nasce = passar(entre(t, 0, 0.5));
  const tamanho = misturar(raio * 0.2, raio, nasce);
  const pousos = [n, n - 1].filter((k) => k >= 0).map((k) => t - (k + 0.78) * CICLO);
  return {
    ...POSE, x, chao, raio: tamanho, forma: nasce, sombra: 1,
    y: chao - tamanho - raio * 0.62 * arco(u),
    giroY: VOLTA * passar(u),
    giroX: 0.16 * Math.sin(Math.PI * u),
    luz: misturar(-1.6, 1.6, entre((t % CICLO) / CICLO, 0.62, 1)),
    ondas: pousos.flatMap((d) => noChao(d, x, chao, raio * 0.5, raio * 2, 0.55)),
  };
}

/* ───────── O voo até o logo de verdade ───────── */

/**
 * Leva a moeda da pose em que está até o logo que já está na tela, com quantas cambalhotas se pedir.
 * Só depois de ficar de frente ela dá lugar à moeda parada do logo. A pose precisa ser sempre a mesma durante o voo.
 */
export function voar(p: Pose, alvo: { x: number; y: number; lado: number }, e: number, cambalhotas: number): Pose {
  const deFrente = (Math.round(p.giroX / VOLTA) + cambalhotas) * VOLTA;
  const raio = misturar(p.raio, alvo.lado / 2, e);
  const y = misturar(p.y, alvo.y, e) - p.raio * 0.5 * cambalhotas * arco(e);
  return {
    ...p, raio, y, x: misturar(p.x, alvo.x, e), chao: misturar(p.chao, alvo.y + raio, e), forma: misturar(p.forma, 1, e),
    giroX: misturar(p.giroX, deFrente, entre(e, 0, 0.62)), giroY: misturar(p.giroY, Math.round(p.giroY / VOLTA) * VOLTA, entre(e, 0, 0.62)),
    alfa: 1 - entre(e, 0.6, 0.95), sombra: 1 - entre(e, 0, 0.25), luz: 9,
    ondas: p.ondas.map((o) => ({ ...o, alfa: o.alfa * (1 - entre(e, 0, 0.3)) })),
  };
}
export const moedaParada = (e: number) => entre(e, 0.55, 0.85);
