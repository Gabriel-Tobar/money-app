/**
 * A moeda do Money, desenhada na hora pela placa de vídeo.
 * É um sólido só, que vai de bolinha a moeda: por isso a transformação não tem corte.
 * Sem placa de vídeo disponível, a mesma animação roda com um desenho mais simples.
 */

/** Medidas em pixels da tela, com o y para baixo. Ângulos em radianos. */
export type Pose = {
  x: number;
  y: number;
  raio: number;
  /** 0 é bolinha, 1 é moeda. */
  forma: number;
  /** Cambalhota (eixo deitado), pião (eixo em pé) e rolagem (de frente). */
  giroX: number;
  giroY: number;
  giroZ: number;
  /** Achata quando bate no chão e estica quando cai: 1 é o normal, e o volume se mantém. */
  estica: number;
  /** Reflexo que varre a face, de -1.6 a 1.6. Fora disso, não aparece. */
  luz: number;
  alfa: number;
  /** Altura do chão. A sombra encolhe e some conforme a moeda sobe. */
  chao: number;
  sombra: number;
  /** Gravado de cédula que se abre a partir de um ponto. `achata` deita o desenho no chão. */
  ondas: Onda[];
};
export type Onda = { x: number; y: number; raio: number; achata: number; alfa: number };
export type Moeda = { desenhar: (p: Pose) => void; medir: () => void; destruir: () => void };

/** Quanto da moeda o símbolo do Money ocupa. O voo até o logo usa isto para casar os dois tamanhos. */
export const SIMBOLO_NA_MOEDA = 0.6;
const ONDAS = 3;
const LADO = 1024;

export const POSE: Pose = { x: 0, y: 0, raio: 0, forma: 1, giroX: 0, giroY: 0, giroZ: 0, estica: 1, luz: 9, alfa: 1, chao: 0, sombra: 0, ondas: [] };

/* ───────── O relevo ───────── */

type Molde = { gravura: Uint8Array; simbolo: Path2D[] };
let molde: Promise<Molde> | null = null;

/** Desenha as duas faces uma vez só e guarda: claro é alto, escuro é fundo. */
export const moldar = () => (molde ??= criarMolde());

async function criarMolde(): Promise<Molde> {
  const familia = getComputedStyle(document.body).fontFamily;
  const [svg] = await Promise.all([
    fetch('/marca/simbolo.svg').then((r) => (r.ok ? r.text() : '')).catch(() => ''),
    document.fonts.load(`800 100px ${familia}`, '$Money').catch(() => {}),
  ]);
  const simbolo = [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => new Path2D(m[1]));

  const folha = () => {
    const papel = document.createElement('canvas');
    [papel.width, papel.height] = [LADO * 2, LADO];
    const c = papel.getContext('2d', { willReadFrequently: true })!;
    c.fillRect(0, 0, LADO * 2, LADO);
    return c;
  };
  const c = folha();
  c.strokeStyle = c.fillStyle = '#fff';
  c.lineJoin = 'round';
  const R = LADO / 2;
  for (const face of [0, 1]) {
    c.setTransform(R, 0, 0, R, R + face * LADO, R);
    const anel = (raio: number, largura: number) => { c.lineWidth = largura; c.beginPath(); c.arc(0, 0, raio, 0, 7); c.stroke(); };
    anel(0.965, 0.07);
    anel(0.852, 0.008);
    anel(0.658, 0.008);
    c.beginPath();
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      c.moveTo(Math.cos(a) * 0.893, Math.sin(a) * 0.893);
      c.arc(Math.cos(a) * 0.893, Math.sin(a) * 0.893, 0.0125, 0, 7);
    }
    c.fill();
    // Guilhochê: duas famílias de curvas que se cruzam, como na borda de uma nota.
    c.globalAlpha = 0.62;
    c.lineWidth = 0.0062;
    for (const sentido of [1, -1]) {
      for (let k = 0; k < 7; k++) {
        c.beginPath();
        for (let i = 0; i <= 480; i++) {
          const a = (i / 480) * Math.PI * 2;
          const r = 0.755 + 0.082 * Math.sin(a * 12 * sentido + (k / 7) * Math.PI * 2) * (0.82 + 0.18 * Math.cos(a * 24));
          if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          else c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    if (face === 0) {
      c.scale(SIMBOLO_NA_MOEDA / 50, SIMBOLO_NA_MOEDA / 50);
      c.translate(-50, -50);
      c.lineWidth = 6;
      for (const p of simbolo) c.stroke(p);
    } else {
      c.scale(0.01, 0.01);
      c.font = `800 86px ${familia}`;
      c.textAlign = 'center';
      const m = c.measureText('$');
      c.fillText('$', 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
  }
  // O desfoque arredonda as quinas do relevo. Uma vez só, no fim: por traço, ele levaria segundos.
  const macia = folha();
  macia.filter = 'blur(1.6px)';
  macia.drawImage(c.canvas, 0, 0);
  // Guarda os números, e não o canvas: a cada tela a moeda é montada de novo, e o canvas antigo pode chegar vazio à placa.
  const pontos = macia.getImageData(0, 0, LADO * 2, LADO).data;
  const gravura = new Uint8Array(LADO * LADO * 2);
  for (let i = 0; i < gravura.length; i++) gravura[i] = pontos[i * 4];
  return { gravura, simbolo };
}

/* ───────── As cores, vindas do tema ───────── */

type Cor = [number, number, number];
function cor(nome: string): Cor {
  const n = parseInt(getComputedStyle(document.documentElement).getPropertyValue(nome).trim().slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const css = ([r, g, b]: Cor, a = 1) => `rgb(${r * 255} ${g * 255} ${b * 255} / ${a})`;
const cores = () => ({ base: cor('--moeda'), claro: cor('--moeda-luz'), linha: cor('--moeda-linha'), sombra: cor('--moeda-sombra') });

/* ───────── Placa de vídeo ───────── */

const VERTICE = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const PIXEL = `#version 300 es
precision highp float;
uniform vec2 uCentro; uniform float uRaio; uniform mat3 uGiro; uniform float uForma; uniform vec2 uEstica;
uniform float uLuz; uniform float uAlfa; uniform vec4 uSombra; uniform float uPixel;
uniform vec4 uOnda[${ONDAS}]; uniform float uOndaAlfa[${ONDAS}];
uniform vec3 uBase; uniform vec3 uClaro; uniform vec3 uLinha; uniform vec3 uCorSombra;
uniform sampler2D uGravura;
out vec4 saida;

const float LONGE = 5.5;

// Disco de borda redonda. Com o miolo zerado sobra só o arredondado: uma esfera.
vec2 fora(vec3 p, vec3 f){ return vec2(length(p.xy) - f.x, abs(p.z) - f.y); }
float solido(vec3 p, vec3 f){ vec2 d = fora(p, f); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - f.z; }

float relevo(vec2 p, float verso, float nivel){
  vec2 u = vec2((verso > 0. ? p.x : -p.x) * .5 + .5, p.y * .5 + .5);
  return textureLod(uGravura, vec2((clamp(u.x, .002, .998) + (verso > 0. ? 0. : 1.)) * .5, u.y), nivel).r;
}

// Estúdio de foto: fundo que clareia para cima, uma luz grande e duas réguas de luz.
float estudio(vec3 r){
  float ceu = smoothstep(-.7, 1., r.y) * .5;
  float grande = smoothstep(.62, .97, dot(r, normalize(vec3(-.42, .62, .66)))) * .75;
  float regua = (1. - smoothstep(.02, .16, abs(dot(r, normalize(vec3(.86, .34, -.1))) - .42))) * .55;
  float baixo = (1. - smoothstep(.02, .2, abs(dot(r, normalize(vec3(-.5, -.8, .1))) - .5))) * .22;
  return ceu + grande + regua + baixo;
}

// Duas ondas de linhas finas que se cruzam: o gravado da cédula.
float gravado(vec2 q, float raio, float achata){
  float d = max(length(q), 1.);
  float a = atan(q.y, q.x) * 12.;
  float s = d / raio;
  float faixa = smoothstep(.12, .62, s) * (1. - smoothstep(.82, 1., s));
  float passo = 11. * uPixel;
  vec2 er = q / d;
  float l = 0.;
  for (int i = 0; i < 2; i++) {
    float k = i == 0 ? 1.15 : -1.15;
    float f = (d - raio * .55) / passo + k * s * cos(a);
    // Inclinação da curva neste ponto: mantém a linha com a mesma espessura em toda parte.
    vec2 g = (er * (1. / passo + k * cos(a) / raio) - vec2(-er.y, er.x) * k * 12. * sin(a) / raio) / vec2(1., achata);
    l = max(l, 1. - smoothstep(.25, 1.25, abs(fract(f) - .5) / length(g) / uPixel));
  }
  return l * faixa;
}

void main(){
  vec2 px = gl_FragCoord.xy;
  vec4 c = vec4(0.);

  for (int i = 0; i < ${ONDAS}; i++) {
    if (uOndaAlfa[i] <= 0.) continue;
    vec2 q = (px - uOnda[i].xy) / vec2(1., uOnda[i].w);
    if (dot(q, q) > uOnda[i].z * uOnda[i].z) continue;
    float a = gravado(q, uOnda[i].z, uOnda[i].w) * uOndaAlfa[i];
    c = vec4(uLinha * a, a) + c * (1. - a);
  }

  if (uSombra.w > 0.) {
    vec2 q = (px - uSombra.xy) / vec2(uSombra.z, uSombra.z * .13);
    float a = exp(-dot(q, q) * 2.2) * uSombra.w;
    c = vec4(uCorSombra * a, a) + c * (1. - a);
  }

  vec2 uv = (px - uCentro) / (uRaio * uEstica);
  if (uAlfa > 0. && uRaio > .5 && dot(uv, uv) < 1.5) {
    vec3 f = mix(vec3(0., 0., 1.), vec3(.955, .062, .045), uForma);
    vec3 olho = vec3(0., 0., LONGE);
    vec3 raioV = normalize(vec3(uv, 0.) - olho);
    vec3 lo = olho * uGiro, ld = raioV * uGiro;
    float t = LONGE - 1.25, perto = 1e3, tp = t;
    for (int i = 0; i < 44; i++) {
      float d = solido(lo + ld * t, f);
      if (d < perto) { perto = d; tp = t; }
      if (d < .0006 || t > LONGE + 1.3) break;
      t += d;
    }
    float um = 1. / (uRaio * min(uEstica.x, uEstica.y));
    float cobre = clamp(1. - max(perto - .002, 0.) / um, 0., 1.) * uAlfa;
    if (cobre > 0.) {
      vec3 p = lo + ld * tp;
      vec2 q = fora(p, f);
      vec2 radial = normalize(p.xy + 1e-5);
      vec3 n = normalize(vec3(radial * max(q.x, 0.), sign(p.z) * max(q.y, 0.)) + vec3(0., 0., 1e-5));
      float frente = abs(dot(ld, n));
      float verso = p.z > 0. ? 1. : -1.;

      // A gravura some conforme a moeda fica de perfil ou pequena, para não cintilar.
      float face = smoothstep(.7, .98, abs(n.z)) * smoothstep(.55, 1., uForma);
      float nivel = max(0., log2(${LADO}. / (2. * uRaio)) - .35) + max(0., -log2(max(frente, .06)) * .7);
      float altura = 0.;
      if (face > 0.) {
        float e = exp2(nivel) / ${LADO}. * 2.;
        altura = relevo(p.xy, verso, nivel);
        vec2 g = vec2(relevo(p.xy + vec2(e, 0.), verso, nivel) - relevo(p.xy - vec2(e, 0.), verso, nivel),
                      relevo(p.xy + vec2(0., e), verso, nivel) - relevo(p.xy - vec2(0., e), verso, nivel));
        n = normalize(n + vec3(-g * 1.05 + p.xy * .13, 0.) * face);
      }
      // Serrilha da borda.
      float lado = smoothstep(.55, .95, length(n.xy)) * (1. - face) * smoothstep(.75, 1., uForma) * smoothstep(26., 70., uRaio / uPixel);
      n = normalize(n + vec3(vec2(-radial.y, radial.x) * sin(atan(p.y, p.x) * 96.) * .55 * lado, 0.));

      vec3 nm = uGiro * n;
      vec3 r = reflect(raioV, nm);
      float luz = estudio(r);

      // Brilho de moeda nova: dois feixes que saem do centro e giram com a inclinação.
      vec3 alvo = normalize(vec3(-.45, .8, .55)) * uGiro;
      float volta = atan(p.y, p.x * verso) - atan(alvo.y, alvo.x * verso);
      float feixe = pow(abs(cos(volta)), 14.) * smoothstep(.02, .45, length(p.xy)) * face * smoothstep(.15, .8, frente);
      float varre = exp(-pow((dot(uv, normalize(vec2(1., .55))) - uLuz) / .2, 2.));
      float contorno = pow(1. - clamp(dot(nm, -raioV), 0., 1.), 3.);
      float quina = smoothstep(.93, 1., dot(r, normalize(vec3(-.42, .62, .66))));

      vec3 tom = uBase * (.5 + .95 * luz);
      tom = mix(tom, uClaro, clamp(luz * luz * .3 + feixe * .34 + altura * face * .3 + contorno * .22, 0., 1.));
      tom *= mix(1., .8 + .28 * altura, face);
      tom += vec3(1.) * (quina * .42 + varre * (.2 + .5 * altura * face + .16 * (1. - face)));
      tom *= .84 + .16 * smoothstep(-1., .4, uv.y);
      c = vec4(clamp(tom, 0., 1.) * cobre, cobre) + c * (1. - cobre);
    }
  }
  saida = c;
}`;

/** Gira na ordem rolagem, pião, cambalhota. Em colunas, como a placa de vídeo espera. */
function girar(x: number, y: number, z: number): number[] {
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(x), Math.cos(x), Math.sin(y), Math.cos(y), Math.sin(z), Math.cos(z)];
  return [
    cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz,
    -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz,
    sy, -sx * cy, cx * cy,
  ];
}

const sombraDe = (p: Pose) => {
  const subida = Math.max(0, p.chao - p.y - p.raio) / Math.max(1, p.raio);
  return { largura: p.raio * (0.95 + subida * 0.35) / Math.sqrt(p.estica), alfa: (p.sombra * p.alfa * 0.5) / (1 + subida * 1.5) };
};

async function naPlaca(tela: HTMLCanvasElement, { gravura }: Molde): Promise<Moeda | null> {
  const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, PIXEL]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  // Espera a placa terminar de preparar o programa sem segurar a página.
  const aviso = gl.getExtension('KHR_parallel_shader_compile');
  while (aviso && !gl.isContextLost() && !gl.getProgramParameter(programa, aviso.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 8));
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p0 = gl.getAttribLocation(programa, 'p');
  gl.enableVertexAttribArray(p0);
  gl.vertexAttribPointer(p0, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LADO * 2, LADO, 0, gl.RED, gl.UNSIGNED_BYTE, gravura);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (nome: string) => gl.getUniformLocation(programa, nome);
  const l = {
    centro: u('uCentro'), raio: u('uRaio'), giro: u('uGiro'), forma: u('uForma'), estica: u('uEstica'), luz: u('uLuz'), alfa: u('uAlfa'),
    sombra: u('uSombra'), pixel: u('uPixel'), onda: u('uOnda'), ondaAlfa: u('uOndaAlfa'),
  };
  const { base, claro, linha, sombra } = cores();
  gl.uniform3fv(u('uBase'), base);
  gl.uniform3fv(u('uClaro'), claro);
  gl.uniform3fv(u('uLinha'), linha);
  gl.uniform3fv(u('uCorSombra'), sombra);

  let [dpr, A] = [1, 1];
  const medir = () => {
    dpr = Math.min(2, devicePixelRatio);
    A = tela.clientHeight;
    [tela.width, tela.height] = [Math.round(tela.clientWidth * dpr), Math.round(A * dpr)];
    gl.viewport(0, 0, tela.width, tela.height);
    gl.uniform1f(l.pixel, dpr);
  };
  medir();

  return {
    medir,
    desenhar(p) {
      const s = sombraDe(p);
      gl.uniform2f(l.centro, p.x * dpr, (A - p.y) * dpr);
      gl.uniform1f(l.raio, p.raio * dpr);
      gl.uniformMatrix3fv(l.giro, false, girar(p.giroX, p.giroY, p.giroZ));
      gl.uniform1f(l.forma, p.forma);
      gl.uniform2f(l.estica, 1 / Math.sqrt(p.estica), p.estica);
      gl.uniform1f(l.luz, p.luz);
      gl.uniform1f(l.alfa, p.alfa);
      gl.uniform4f(l.sombra, p.x * dpr, (A - p.chao) * dpr, s.largura * dpr, s.alfa);
      const ondas = Array.from({ length: ONDAS }, (_, i) => p.ondas[i]);
      gl.uniform4fv(l.onda, ondas.flatMap((o) => (o ? [o.x * dpr, (A - o.y) * dpr, Math.max(1, o.raio * dpr), o.achata] : [0, 0, 1, 1])));
      gl.uniform1fv(l.ondaAlfa, ondas.map((o) => o?.alfa ?? 0));
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destruir: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

/* ───────── Sem placa de vídeo ───────── */

function noPapel(tela: HTMLCanvasElement, { simbolo }: Molde): Moeda {
  const c = tela.getContext('2d')!;
  const { base, claro, linha, sombra } = cores();
  const familia = getComputedStyle(document.body).fontFamily;
  const medir = () => {
    const dpr = Math.min(2, devicePixelRatio);
    [tela.width, tela.height] = [Math.round(tela.clientWidth * dpr), Math.round(tela.clientHeight * dpr)];
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  medir();
  return {
    medir,
    desenhar(p) {
      c.clearRect(0, 0, tela.clientWidth, tela.clientHeight);
      c.lineWidth = 1;
      for (const o of p.ondas) {
        c.strokeStyle = css(linha, o.alfa * 0.7);
        for (const k of [0.55, 0.7, 0.85]) { c.beginPath(); c.ellipse(o.x, o.y, o.raio * k, o.raio * k * o.achata, 0, 0, 7); c.stroke(); }
      }
      const s = sombraDe(p);
      c.fillStyle = css(sombra, s.alfa * 0.6);
      c.beginPath();
      c.ellipse(p.x, p.chao, s.largura, s.largura * 0.12, 0, 0, 7);
      c.fill();
      if (p.alfa <= 0 || p.raio < 0.5) return;

      const [frenteX, frenteY] = [Math.cos(p.giroY), Math.cos(p.giroX)];
      const fino = (v: number) => 1 - p.forma + p.forma * Math.max(0.12, Math.abs(v));
      c.save();
      c.globalAlpha = p.alfa;
      c.translate(p.x, p.y);
      c.scale((p.raio / Math.sqrt(p.estica)) * fino(frenteX), p.raio * p.estica * fino(frenteY));
      const brilho = c.createRadialGradient(-0.35, -0.45, 0.05, 0, 0, 1.1);
      brilho.addColorStop(0, css(claro));
      brilho.addColorStop(0.45, css(base));
      c.fillStyle = brilho;
      c.beginPath();
      c.arc(0, 0, 1, 0, 7);
      c.fill();
      if (p.forma > 0.6) {
        c.globalAlpha = p.alfa * (p.forma - 0.6) * 2.5;
        c.strokeStyle = c.fillStyle = css(claro);
        c.lineWidth = 0.05;
        c.beginPath();
        c.arc(0, 0, 0.86, 0, 7);
        c.stroke();
        c.rotate(-p.giroZ);
        if (frenteX * frenteY >= 0) {
          c.scale(SIMBOLO_NA_MOEDA / 50, SIMBOLO_NA_MOEDA / 50);
          c.translate(-50, -50);
          c.lineWidth = 6;
          for (const d of simbolo) c.stroke(d);
        } else {
          c.scale(0.01, 0.01);
          c.font = `800 96px ${familia}`;
          c.textAlign = 'center';
          c.fillText('$', 0, 34);
        }
      }
      c.restore();
    },
    destruir: () => {},
  };
}

export async function criarMoeda(tela: () => HTMLCanvasElement): Promise<Moeda> {
  const m = await moldar();
  // Um canvas só aceita um tipo de desenho: se a placa recusar, começa de um canvas novo.
  return (await naPlaca(tela(), m)) ?? noPapel(tela(), m);
}
