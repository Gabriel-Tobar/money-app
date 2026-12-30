'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useTextos } from './textos';

export type Serie = { nome: string; cor: string };
export type Tabela = { colunas: string[]; linhas: (string | number)[][] };

/** Moldura de gráfico: título, legenda e a mesma informação em tabela. */
export function Grafico({ titulo, detalhe, legenda, traco, tabela, className = '', children }: { titulo: string; detalhe?: string; legenda?: Serie[]; traco?: boolean; tabela: Tabela; className?: string; children: ReactNode }) {
  const { t, formatar } = useTextos();
  const [emTabela, setEmTabela] = useState(false);
  return (
    <section className={`folha ${className}`}>
      <div className="folha-topo">
        <div><h2>{titulo}</h2>{detalhe && <p>{detalhe}</p>}</div>
        <button type="button" className="botao-texto" onClick={() => setEmTabela(!emTabela)}>{emTabela ? t('Ver gráfico') : t('Ver tabela')}</button>
      </div>
      {emTabela ? (
        <div className="tabela-rola" style={{ maxHeight: 300 }}>
          <table className="tabela">
            <thead><tr>{tabela.colunas.map((c, i) => <th key={c} className={i ? 'dir' : undefined}>{c}</th>)}</tr></thead>
            <tbody>{tabela.linhas.map((l) => <tr key={String(l[0])}>{l.map((c, i) => <td key={i} className={i ? 'dir' : undefined}>{typeof c === 'number' ? formatar(c) : c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <>
          {legenda && <div className="legenda">{legenda.map((s) => <span key={s.nome}><i className={traco ? 'traco' : undefined} style={{ background: s.cor }} />{s.nome}</span>)}</div>}
          {children}
        </>
      )}
    </section>
  );
}

function useLargura() {
  const ref = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLargura(Math.floor(e.contentRect.width)));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return [ref, largura] as const;
}

/** Marcas redondas para o eixo: passos de 1, 2, 2,5 ou 5. */
function marcas(min: number, max: number, alvo = 4): number[] {
  const alcance = Math.max(max - min, 10000);
  const base = 10 ** Math.floor(Math.log10(alcance / alvo));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * base).find((p) => alcance / p <= alvo) ?? base * 10;
  const lista: number[] = [];
  for (let v = Math.floor(min / passo) * passo; v < max + passo - 1e-6; v += passo) lista.push(Math.round(v));
  return lista.length > 1 ? lista : [0, passo];
}

type LinhaDoBalao = { nome: string; cor?: string; valor: number };

function Balao({ x, largura, titulo, linhas }: { x: number; largura: number; titulo: string; linhas: LinhaDoBalao[] }) {
  const { formatar } = useTextos();
  const direita = x > largura / 2;
  return (
    <div className="balao" style={{ transform: `translateX(${Math.round(direita ? x - 14 : x + 14)}px) ${direita ? 'translateX(-100%)' : ''}` }}>
      <p>{titulo}</p>
      {linhas.map((l) => <div key={l.nome}><i style={{ background: l.cor ?? 'transparent' }} /><strong>{formatar(l.valor)}</strong><span>{l.nome}</span></div>)}
    </div>
  );
}

const M = { topo: 14, base: 26, esq: 54, dir: 8 };

const Marca = ({ x, y, cor }: { x: number; y: number; cor: string }) => <rect x={x - 4.5} y={y - 4.5} width={9} height={9} fill={cor} stroke="var(--folha)" strokeWidth={2} />;

function Eixo({ ticks, y, largura }: { ticks: number[]; y: (v: number) => number; largura: number }) {
  const { compacto } = useTextos();
  return (
    <>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={M.esq} x2={largura - M.dir} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--linha-forte)' : 'var(--grade)'} />
          <text x={M.esq - 10} y={y(t) + 4} textAnchor="end">{compacto(t)}</text>
        </g>
      ))}
    </>
  );
}

export type Coluna = { rotulo: string; titulo: string; valores: number[] };

/** Colunas lado a lado, uma por série. */
export function Colunas({ dados, series, saldo, altura = 230 }: { dados: Coluna[]; series: Serie[]; saldo?: string; altura?: number }) {
  const { formatar } = useTextos();
  const [ref, largura] = useLargura();
  const [ativo, setAtivo] = useState<number | null>(null);
  const ticks = marcas(0, Math.max(0, ...dados.flatMap((d) => d.valores)));
  const topo = ticks.at(-1)!;
  const y = (v: number) => M.topo + (1 - Math.max(0, v) / topo) * (altura - M.topo - M.base);
  const faixa = Math.max(0, largura - M.esq - M.dir) / dados.length;
  const w = Math.min(22, Math.max(4, (faixa * 0.62 - 2 * (series.length - 1)) / series.length));
  const grupo = w * series.length + 2 * (series.length - 1);
  const cadaRotulo = Math.ceil(46 / Math.max(1, faixa));
  const centro = (i: number) => M.esq + faixa * (i + 0.5);

  return (
    <div className="grafico" ref={ref} style={{ height: altura }} onPointerLeave={() => setAtivo(null)}>
      {largura > 0 && (
        <svg width={largura} height={altura}>
          <Eixo ticks={ticks} y={y} largura={largura} />
          {dados.map((d, i) => (
            <g key={d.titulo}>
              {ativo === i && <rect x={M.esq + faixa * i} y={M.topo - 6} width={faixa} height={altura - M.topo - M.base + 6} fill="var(--papel)" />}
              {d.valores.map((v, s) => {
                const x = centro(i) - grupo / 2 + s * (w + 2);
                const h = y(0) - y(v);
                return v > 0 && <rect key={series[s].nome} fill={series[s].cor} x={x} y={y(v)} width={w} height={h} />;
              })}
              {(dados.length - 1 - i) % cadaRotulo === 0 && <text x={centro(i)} y={altura - 7} textAnchor="middle">{d.rotulo}</text>}
              <rect
                className="alvo" x={M.esq + faixa * i} y={0} width={faixa} height={altura} tabIndex={0} role="img"
                aria-label={`${d.titulo}: ${series.map((s, k) => `${s.nome} ${formatar(d.valores[k])}`).join(', ')}`}
                onPointerEnter={() => setAtivo(i)} onPointerDown={() => setAtivo(i)} onFocus={() => setAtivo(i)} onBlur={() => setAtivo(null)}
              />
            </g>
          ))}
        </svg>
      )}
      {ativo !== null && dados[ativo] && (
        <Balao x={centro(ativo)} largura={largura} titulo={dados[ativo].titulo}
          linhas={[...series.map((s, k) => ({ ...s, valor: dados[ativo].valores[k] })), ...(saldo ? [{ nome: saldo, valor: dados[ativo].valores[0] - dados[ativo].valores[1] }] : [])]} />
      )}
    </div>
  );
}

export type LinhaDoGrafico = Serie & { valores: number[]; area?: boolean };

/** Linhas sobre o mesmo eixo. A primeira é a principal e leva o valor escrito na ponta. */
export function Linhas({ series, rotulos, titulos, altura = 230 }: { series: LinhaDoGrafico[]; rotulos: string[]; titulos: string[]; altura?: number }) {
  const { t, formatar } = useTextos();
  const [ref, largura] = useLargura();
  const [ativo, setAtivo] = useState<number | null>(null);
  const todos = series.flatMap((s) => s.valores);
  const ticks = marcas(Math.min(0, ...todos), Math.max(0, ...todos));
  const [min, max] = [ticks[0], ticks.at(-1)!];
  const n = rotulos.length;
  const y = (v: number) => M.topo + ((max - v) / (max - min)) * (altura - M.topo - M.base);
  const x = (i: number) => M.esq + 8 + (n > 1 ? (i / (n - 1)) * Math.max(0, largura - M.esq - M.dir - 16) : 0);
  const caminho = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('');
  const cadaRotulo = Math.max(1, Math.ceil((n * 44) / Math.max(1, largura - M.esq)));

  const apontar = (e: PointerEvent) => {
    const px = e.clientX - ref.current!.getBoundingClientRect().left;
    setAtivo(Math.max(0, Math.min(n - 1, Math.round(((px - M.esq - 8) / Math.max(1, largura - M.esq - M.dir - 16)) * (n - 1)))));
  };
  const teclar = (e: KeyboardEvent) => {
    const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    setAtivo((a) => Math.max(0, Math.min(n - 1, (a ?? series[0].valores.length - 1) + passo)));
  };
  const ponta = series[0].valores.length - 1;

  return (
    <div className="grafico" ref={ref} style={{ height: altura }} onPointerLeave={() => setAtivo(null)}>
      {largura > 0 && (
        <svg width={largura} height={altura}>
          <Eixo ticks={ticks} y={y} largura={largura} />
          {rotulos.map((r, i) => i % cadaRotulo === 0 && <text key={i} x={x(i)} y={altura - 7} textAnchor="middle">{r}</text>)}
          {ativo !== null && <line x1={x(ativo)} x2={x(ativo)} y1={M.topo - 4} y2={altura - M.base} stroke="var(--linha-forte)" />}
          {[...series].reverse().map((s) => s.valores.length > 0 && (
            <g key={s.nome}>
              {s.area && <path d={`${caminho(s.valores)}L${x(s.valores.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={s.cor} opacity={0.1} />}
              <path d={caminho(s.valores)} fill="none" stroke={s.cor} strokeWidth={2} strokeLinejoin="miter" />
            </g>
          ))}
          {ponta >= 0 && ativo === null && (
            <>
              <Marca x={x(ponta)} y={y(series[0].valores[ponta])} cor={series[0].cor} />
              <text className="forte" x={x(ponta) + (x(ponta) > largura - 90 ? 6 : 0)} y={y(series[0].valores[ponta]) - 12} textAnchor={x(ponta) > largura - 90 ? 'end' : 'middle'}
                stroke="var(--folha)" strokeWidth={4} paintOrder="stroke">{formatar(series[0].valores[ponta])}</text>
            </>
          )}
          {ativo !== null && series.map((s) => s.valores[ativo] !== undefined && <Marca key={s.nome} x={x(ativo)} y={y(s.valores[ativo])} cor={s.cor} />)}
          <rect className="alvo" x={M.esq} y={0} width={Math.max(0, largura - M.esq)} height={altura} tabIndex={0} role="img"
            aria-label={t('{series}. Use as setas para ver os valores.', { series: series.map((s) => s.nome).join(', ') })}
            onPointerMove={apontar} onPointerDown={apontar} onKeyDown={teclar} onFocus={() => setAtivo((a) => a ?? Math.max(0, ponta))} onBlur={() => setAtivo(null)} />
        </svg>
      )}
      {ativo !== null && (
        <Balao x={x(ativo)} largura={largura} titulo={titulos[ativo]} linhas={series.flatMap((s) => (s.valores[ativo] !== undefined ? [{ ...s, valor: s.valores[ativo] }] : []))} />
      )}
    </div>
  );
}
