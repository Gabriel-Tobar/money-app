'use client';

import { Search } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { hoje, mesDe } from '@/lib/datas';
import { endereco } from '@/lib/painel';
import { gruposDeOrigem, opcoesDe, Selecao } from './selecao';
import { useTextos } from './textos';

type Opcao = { id: number; nome: string };

/** `periodo` são as datas vindas do Início; sem elas, vale o mês. */
export function Filtros({ mes, periodo, atuais, contas, cartoes, categorias }: {
  mes: string; periodo: { de: string; ate: string } | null; atuais: Record<string, string>; contas: Opcao[]; cartoes: Opcao[]; categorias: (Opcao & { tipo: string; icone: string; cor: string })[];
}) {
  const x = useTextos();
  const { t } = x;
  const router = useRouter();
  const caminho = usePathname();
  const [busca, setBusca] = useState(atuais.busca);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const base: Record<string, string> = { ...(periodo ?? { mes: mes === mesDe(hoje()) ? '' : mes }), ...atuais, busca };
  const ir = (troca: Record<string, string>) => {
    clearTimeout(espera.current);
    router.replace(endereco(caminho, base, troca), { scroll: false });
  };
  useEffect(() => () => clearTimeout(espera.current), []);
  const temFiltro = Object.values({ ...atuais, busca }).some(Boolean);
  const doTipo = (tipo: string) => opcoesDe(categorias.filter((c) => c.tipo === tipo), x);

  return (
    <div className="filtros" role="search">
      <div className="busca">
        <Search size={17} aria-hidden />
        <input className="entrada" type="search" placeholder={t('Buscar em todos os meses')} aria-label={t('Buscar em todos os meses')} value={busca}
          onChange={(e) => { const v = e.target.value; setBusca(v); clearTimeout(espera.current); espera.current = setTimeout(() => ir({ busca: v.trim() }), 300); }} />
      </div>
      <Selecao aria-label={t('Tipo')} valor={atuais.tipo} aoMudar={(tipo) => ir({ tipo })} grupos={[{ opcoes: [
        { valor: '', nome: t('Todos os tipos') }, { valor: 'saida', nome: t('Gastos') }, { valor: 'entrada', nome: t('Entradas') },
        { valor: 'transferencia', nome: t('Transferências') }, { valor: 'fatura', nome: t('Pagamentos de fatura') }, { valor: 'pendente', nome: t('Pendentes') },
      ] }]} />
      <Selecao aria-label={t('Categoria')} valor={atuais.categoria} aoMudar={(categoria) => ir({ categoria })} grupos={[
        { opcoes: [{ valor: '', nome: t('Todas as categorias') }, { valor: 'nenhuma', nome: t('Sem categoria') }] },
        { rotulo: t('Gastos'), opcoes: doTipo('saida') }, { rotulo: t('Entradas'), opcoes: doTipo('entrada') },
      ]} />
      <Selecao aria-label={t('Conta ou cartão')} valor={atuais.origem} aoMudar={(origem) => ir({ origem })}
        grupos={[{ opcoes: [{ valor: '', nome: t('Todas as contas') }] }, ...gruposDeOrigem(contas, cartoes, x)]} />
      {temFiltro && <button type="button" className="botao-texto" onClick={() => { setBusca(''); ir({ busca: '', tipo: '', categoria: '', origem: '' }); }}>{t('Limpar filtros')}</button>}
    </div>
  );
}
