'use client';

import { ArrowDownUp, CalendarClock, ChartColumn, CreditCard, Gauge, Landmark, LayoutDashboard, LogOut, Menu as TresRiscos, Repeat, Settings, Tags, Target, X, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { sair } from '@/acoes/sessao';
import type { Chave } from '@/lib/idioma';
import { EsperaDoLink } from './espera';
import { useLancamento } from './lancamento';
import { useTextos } from './textos';

type Item = { href: string; nome: Chave; icone: LucideIcon };
const INICIO: Item = { href: '/inicio', nome: 'Início', icone: LayoutDashboard };
const LANCAMENTOS: Item = { href: '/lancamentos', nome: 'Lançamentos', icone: ArrowDownUp };
const VENCIMENTOS: Item = { href: '/vencimentos', nome: 'Vencimentos', icone: CalendarClock };
const ORCAMENTO: Item = { href: '/orcamento', nome: 'Orçamento', icone: Gauge };
const METAS: Item = { href: '/metas', nome: 'Metas', icone: Target };
const FIXAS: Item = { href: '/contas-fixas', nome: 'Contas fixas', icone: Repeat };
const CONTAS: Item = { href: '/contas', nome: 'Contas', icone: Landmark };
const CARTOES: Item = { href: '/cartoes', nome: 'Cartões', icone: CreditCard };
const RELATORIOS: Item = { href: '/relatorios', nome: 'Relatórios', icone: ChartColumn };
const AJUSTES: Item[] = [{ href: '/categorias', nome: 'Categorias', icone: Tags }, { href: '/configuracoes', nome: 'Configurações', icone: Settings }];
const GRUPOS = [[INICIO, LANCAMENTOS, VENCIMENTOS], [ORCAMENTO, METAS, FIXAS], [CONTAS, CARTOES, RELATORIOS]];
// No celular, o mais usado fica na barra de baixo e o resto nos três riscos.
const NO_MENU_DO_CELULAR = [[ORCAMENTO, METAS, FIXAS], [CONTAS, RELATORIOS], AJUSTES];

/**
 * Página pedida antes do toque abre na hora. Na lista do laptop, o pedido sai quando o mouse chega no botão;
 * no celular não há mouse, então `prefetch` traz logo as poucas que estão à vista.
 */
function LinkDoMenu({ href, ativo, onClick, children }: { href: string; ativo: boolean; onClick: () => void; children: ReactNode }) {
  const [perto, setPerto] = useState(false);
  return (
    <Link href={href} prefetch={perto || null} className="menu-item" aria-current={ativo ? 'page' : undefined} onPointerEnter={() => setPerto(true)} onFocus={() => setPerto(true)} onClick={onClick}>
      {children}
    </Link>
  );
}

export function Menu({ nome, email, atrasados }: { nome: string; email: string; atrasados: number }) {
  const { t } = useTextos();
  const caminho = usePathname();
  const { abrir } = useLancamento();
  const gaveta = useRef<HTMLDialogElement>(null);
  const realce = useRef<HTMLSpanElement>(null);

  /** O realce desliza de um botão para o outro acompanhando o mouse. */
  const realcar = (e: PointerEvent<HTMLElement>) => {
    const item = (e.target as HTMLElement).closest<HTMLElement>('.menu-item');
    const r = realce.current!;
    if (!item) return;
    if (!r.hasAttribute('data-ativo')) { r.style.transition = 'none'; requestAnimationFrame(() => { r.style.transition = ''; }); }
    r.style.transform = `translateY(${item.offsetTop}px)`;
    r.style.height = `${item.offsetHeight}px`;
    r.toggleAttribute('data-ativo', true);
  };

  const fechar = () => gaveta.current?.close();
  const link = ({ href, nome: chave, icone: I }: Item) => (
    <li key={href}>
      <LinkDoMenu href={href} ativo={caminho === href} onClick={fechar}>
        <I size={19} strokeWidth={1.8} aria-hidden />
        {t(chave)}
        {href === '/vencimentos' && atrasados > 0 && <b title={t('{n} em atraso', { n: atrasados })}>{atrasados}</b>}
        <EsperaDoLink />
      </LinkDoMenu>
    </li>
  );
  const pessoa = (
    <div className="menu-pessoa">
      <div><strong>{nome}</strong><small>{email}</small></div>
      <form action={sair}><button className="botao-icone" aria-label={t('Sair')} title={t('Sair')}><LogOut size={18} /></button></form>
    </div>
  );
  const naBarra = ({ href, nome: chave, icone: I }: Item) => (
    <Link href={href} prefetch aria-current={caminho === href ? 'page' : undefined}>
      <I size={21} strokeWidth={1.8} aria-hidden />{t(chave)}{href === '/vencimentos' && atrasados > 0 && <b aria-label={t('{n} em atraso', { n: atrasados })}>{atrasados}</b>}<EsperaDoLink />
    </Link>
  );
  const marca = <Link href="/inicio" className="marca"><EsperaDoLink /><span className="simbolo" />Money</Link>;

  return (
    <>
      <aside className="menu" onPointerOver={realcar} onPointerLeave={() => realce.current!.removeAttribute('data-ativo')}>
        <span className="menu-realce" ref={realce} aria-hidden />
        {marca}
        <nav aria-label={t('Principal')}>{GRUPOS.map((g) => <ul key={g[0].href}>{g.map(link)}</ul>)}</nav>
        <div className="menu-fim"><ul>{AJUSTES.map(link)}</ul>{pessoa}</div>
      </aside>

      <header className="topo-celular">
        {marca}
        <button type="button" className="botao-icone" aria-label={t('Abrir menu')} onClick={() => gaveta.current?.showModal()}><TresRiscos size={24} /></button>
      </header>
      <dialog ref={gaveta} className="gaveta" aria-label={t('Menu')} onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}>
        <div>
          <header><span className="marca"><span className="simbolo" />Money</span><button type="button" className="botao-icone" aria-label={t('Fechar')} onClick={fechar}><X size={22} /></button></header>
          <nav aria-label={t('Outras páginas')}>{NO_MENU_DO_CELULAR.map((g) => <ul key={g[0].href}>{g.map(link)}</ul>)}</nav>
          {pessoa}
        </div>
      </dialog>
      <nav className="barra-celular" aria-label={t('Mais usadas')}>
        {naBarra(INICIO)}
        {naBarra(LANCAMENTOS)}
        <button type="button" className="novo" onClick={() => abrir()} aria-label={t('Novo lançamento')}><i aria-hidden />{t('Lançar')}</button>
        {naBarra(VENCIMENTOS)}
        {naBarra(CARTOES)}
      </nav>
    </>
  );
}
