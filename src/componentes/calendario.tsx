'use client';

import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { diaValido, hoje as diaDeHoje, inicioDoMes, maiuscula, mesDe, numeroDaSemana, SEMANA, somarDias, somarMes, somarMeses } from '@/lib/datas';
import { montarData } from '@/lib/interpretar';
import { useFlutuante } from './flutuante';
import { useTextos } from './textos';

/** Um mês de cada vez. Com `de` e `ate` diferentes, pinta o intervalo; com só `de`, acompanha o mouse até o segundo dia. */
export function Calendario({ de, ate, max, aoEscolher, focar }: { de: string | null; ate: string | null; max?: string; aoEscolher: (dia: string) => void; focar?: boolean }) {
  const { t, idioma, nomeDoMes, diaPorExtenso } = useTextos();
  const hoje = diaDeHoje();
  const [cursor, setCursor] = useState(ate ?? de ?? hoje);
  const [sobre, setSobre] = useState<string | null>(null);
  const grade = useRef<HTMLDivElement>(null);
  const pediuFoco = useRef(Boolean(focar));
  const mes = mesDe(cursor);
  const semanaComecaEm = idioma === 'pt' ? 0 : 1;
  const primeiro = somarDias(inicioDoMes(mes), -((numeroDaSemana(inicioDoMes(mes)) - semanaComecaEm + 7) % 7));

  useEffect(() => {
    if (pediuFoco.current) grade.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
    pediuFoco.current = false;
  }, [cursor]);

  const fim = ate ?? (de && sobre ? sobre : de);
  const [a, b] = de && fim ? [de, fim].sort() : [null, null];
  const teclar = (e: KeyboardEvent) => {
    const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const para = passo ? somarDias(cursor, passo) : e.key === 'PageUp' ? somarMeses(cursor, -1) : e.key === 'PageDown' ? somarMeses(cursor, 1) : null;
    if (!para) return;
    e.preventDefault();
    pediuFoco.current = true;
    setCursor(para);
    setSobre(para);
  };
  const navegar = (meses: number, rotulo: string, Icone: typeof ChevronLeft) => (
    <button type="button" className="botao-icone" aria-label={rotulo} onClick={() => setCursor(inicioDoMes(somarMes(mes, meses)))}><Icone size={17} /></button>
  );

  return (
    <div className="calendario">
      <header>
        {navegar(-12, t('Ano anterior'), ChevronsLeft)}{navegar(-1, t('Mês anterior'), ChevronLeft)}
        <strong aria-live="polite">{maiuscula(nomeDoMes(mes))}</strong>
        {navegar(1, t('Próximo mês'), ChevronRight)}{navegar(12, t('Próximo ano'), ChevronsRight)}
      </header>
      <div className="calendario-semana" aria-hidden>
        {Array.from({ length: 7 }, (_, i) => <span key={i}>{SEMANA[idioma][(i + semanaComecaEm) % 7].slice(0, 3)}</span>)}
      </div>
      <div className="calendario-dias" ref={grade} onKeyDown={teclar} onPointerLeave={() => setSobre(null)}>
        {Array.from({ length: 42 }, (_, i) => {
          const dia = somarDias(primeiro, i);
          return (
            <button
              key={dia} type="button" tabIndex={dia === cursor ? 0 : -1} disabled={max !== undefined && dia > max} aria-label={diaPorExtenso(dia)}
              aria-pressed={dia === a || dia === b} aria-current={dia === hoje ? 'date' : undefined}
              data-fora={mesDe(dia) !== mes || undefined} data-meio={(a && b && dia > a && dia < b) || undefined}
              onPointerEnter={() => setSobre(dia)} onClick={() => { setCursor(dia); aoEscolher(dia); }}
            >{Number(dia.slice(8))}</button>
          );
        })}
      </div>
    </div>
  );
}

const escrever = (dia: string) => (dia ? dia.split('-').reverse().join('/') : '');
// A barra digitada fecha o número: "5/" vira "05/".
const mascarar = (texto: string) => {
  const d = texto.replace(/^(\d)\//, '0$1/').replace(/^(\d\d\/)(\d)\//, '$10$2/').replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};
const ler = (texto: string): string | null => {
  const [d, m, a] = texto.split('/');
  const dia = `${a}-${m}-${d}`;
  return diaValido(dia) ? dia : null;
};

/** Data que se digita só com números ou se escolhe no calendário. */
export function CampoDeData({ id, name, valor, inicial = '', aoMudar, max, ...aria }: {
  id?: string; name: string; valor?: string; inicial?: string; aoMudar?: (dia: string) => void; max?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string;
}) {
  const { t } = useTextos();
  const [interno, setInterno] = useState(inicial);
  // O que está sendo digitado e ainda não é uma data.
  const [rascunho, setRascunho] = useState<string | null>(null);
  const atual = valor ?? interno;
  const calendario = useId();
  const { ancora, aberta, fechar, caixa } = useFlutuante({ largura: 316, altura: 372 });

  const mudar = (dia: string) => { setRascunho(null); setInterno(dia); aoMudar?.(dia); };
  const digitar = (texto: string) => {
    const t2 = mascarar(texto);
    const dia = ler(t2);
    if (dia || !t2) mudar(dia ?? '');
    else setRascunho(t2);
  };
  // "15/3" e "15/03/27" também valem: ao sair do campo, a data se completa. Sem ano, vale a mais próxima de hoje.
  const completar = () => {
    if (rascunho === null) return;
    const [d, m, a] = rascunho.split('/');
    const dia = m && (!a || a.length === 2) ? montarData(d, m, a, diaDeHoje()) : null;
    if (dia) mudar(dia);
  };

  return (
    <div className="com-botao">
      <input
        {...aria} id={id} className="entrada num" inputMode="numeric" autoComplete="off" placeholder={t('dd/mm/aaaa')} value={rascunho ?? escrever(atual)}
        onChange={(e) => digitar(e.target.value)} onBlur={completar} onKeyDown={(e) => { if (e.key === 'Enter') completar(); }} onFocus={(e) => e.target.select()}
      />
      <input type="hidden" name={name} value={rascunho ? 'incompleta' : atual} />
      <button ref={ancora} type="button" className="botao-icone" popoverTarget={calendario} aria-label={t('Abrir calendário')}><CalendarDays size={18} /></button>
      <div {...caixa} id={calendario} className="flutuante">
        {aberta && <Calendario de={atual || null} ate={atual || null} max={max} focar aoEscolher={(dia) => { mudar(dia); fechar(); ancora.current?.focus(); }} />}
      </div>
    </div>
  );
}
