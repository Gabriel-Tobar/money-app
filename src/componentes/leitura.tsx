'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useTextos } from './textos';

export function TopoDoArtigo() {
  const { t } = useTextos();
  const barra = useRef<HTMLDivElement>(null);
  const caminho = usePathname();
  const router = useRouter();
  useEffect(() => {
    const medir = () => {
      if (!barra.current) return;
      const total = document.documentElement.scrollHeight - innerHeight;
      barra.current.style.transform = `scaleX(${total > 0 ? Math.min(1, scrollY / total) : 0})`;
    };
    medir();
    addEventListener('scroll', medir, { passive: true });
    addEventListener('resize', medir);
    return () => { removeEventListener('scroll', medir); removeEventListener('resize', medir); };
  }, []);
  const item = (href: string, nome: string) => <Link href={href} replace aria-current={caminho === href ? 'page' : undefined}>{nome}</Link>;
  return (
    <header className="artigo-topo">
      <div>
        <Link href="/" className="marca"><span className="simbolo" />Money</Link>
        <nav aria-label={t('Documentos')}>
          {item('/termos-de-uso', t('Termos de uso'))}
          {item('/termos-de-privacidade', t('Privacidade'))}
          <a href="/" className="voltar" onClick={(e) => { if (history.length > 1) { e.preventDefault(); router.back(); } }}>{t('Voltar')}</a>
        </nav>
      </div>
      <div className="artigo-progresso" ref={barra} />
    </header>
  );
}

export function Sumario({ itens }: { itens: { id: string; titulo: string }[] }) {
  const { t } = useTextos();
  const [ativo, setAtivo] = useState(itens[0].id);
  useEffect(() => {
    const secoes = itens.map((i) => document.getElementById(i.id)!);
    const medir = () => {
      const fim = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      const atual = fim ? secoes.at(-1)! : (secoes.findLast((s) => s.getBoundingClientRect().top < 160) ?? secoes[0]);
      setAtivo(atual.id);
    };
    medir();
    addEventListener('scroll', medir, { passive: true });
    return () => removeEventListener('scroll', medir);
  }, [itens]);
  return (
    <nav className="sumario" aria-labelledby="titulo-sumario">
      <h2 id="titulo-sumario">{t('Neste texto')}</h2>
      {itens.map((i) => <a key={i.id} href={`#${i.id}`} aria-current={ativo === i.id ? 'location' : undefined}>{i.titulo}</a>)}
    </nav>
  );
}
