import { categorias } from '@/banco/consultas';
import { CategoriaLinha, NovaCategoria } from '@/componentes/categorias';
import { Folha, Topo } from '@/componentes/pagina';
import { textos, titulo } from '@/lib/preferencias';
import { exigirUsuario } from '@/lib/sessao';

export const generateMetadata = titulo('Categorias');

export default async function Categorias() {
  const u = await exigirUsuario();
  const { t } = await textos();
  const lista = categorias(u.id);
  const grupo = (titulo: string, tipo: 'saida' | 'entrada') => {
    const itens = lista.filter((c) => c.tipo === tipo);
    return <Folha className="c6" titulo={titulo}><ul className="lista">{itens.map((c) => <CategoriaLinha key={c.id} categoria={c} outras={itens.filter((o) => o.id !== c.id)} />)}</ul></Folha>;
  };
  return (
    <>
      <Topo titulo={t('Categorias')}><NovaCategoria /></Topo>
      <div className="grade" style={{ alignItems: 'start' }}>{grupo(t('Gastos'), 'saida')}{grupo(t('Entradas'), 'entrada')}</div>
    </>
  );
}
